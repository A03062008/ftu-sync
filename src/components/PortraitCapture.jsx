import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Lock,
  UserRound,
  EyeOff,
} from 'lucide-react';
import { Badge, Button, Card } from './ui';
import { uploadLivePortrait } from '../utils/liveApi';

const MAX_LONG_EDGE_PX = 800;
const MAX_UPLOAD_BYTES = 950 * 1024; // < 1MB compressed JPEG

/**
 * FR-04 Optional Live Portrait Capture with Progressive Reveal.
 * - Optional: users can skip and use an anonymous avatar at any time.
 * - Compresses client-side to <= 800px long edge and < 1MB JPEG.
 * - Stops all MediaStream tracks immediately on capture, skip, page hide, or unmount.
 * - Gracefully handles in-app browser camera blocks (Zalo/Messenger) without blocking flow.
 */
export default function PortraitCapture({
  accessToken,
  portraitPath,
  portraitPreviewUrl,
  skipped = false,
  onPortraitConfirmed,
  onSkipPortrait,
  isLocked = false,
  disabled = false,
}) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const isMountedRef = useRef(true);

  const [cameraState, setCameraState] = useState(
    portraitPath ? 'confirmed' : skipped ? 'skipped' : 'idle'
  ); // 'idle' | 'starting' | 'streaming' | 'preview' | 'uploading' | 'confirmed' | 'skipped'
  const [capturedDataUrl, setCapturedDataUrl] = useState(
    portraitPreviewUrl || ''
  );
  const [cameraError, setCameraError] = useState('');
  const [uploadError, setUploadError] = useState('');

  const stopCameraStream = useCallback(() => {
    const stream = streamRef.current;
    if (stream) {
      stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    if (portraitPreviewUrl && !capturedDataUrl) {
      setCapturedDataUrl(portraitPreviewUrl);
    }
    if (portraitPath && cameraState === 'idle') {
      setCameraState('confirmed');
    }
  }, [portraitPreviewUrl, portraitPath, capturedDataUrl, cameraState]);

  // Always stop camera tracks on hide / navigation / unmount (FR-04)
  useEffect(() => {
    isMountedRef.current = true;
    const handleVisibilityOrHide = () => {
      if (document.hidden) {
        stopCameraStream();
        if (isMountedRef.current) {
          setCameraState((prev) =>
            prev === 'streaming' || prev === 'starting' ? 'idle' : prev
          );
        }
      }
    };

    window.addEventListener('pagehide', stopCameraStream);
    document.addEventListener('visibilitychange', handleVisibilityOrHide);

    return () => {
      isMountedRef.current = false;
      window.removeEventListener('pagehide', stopCameraStream);
      document.removeEventListener('visibilitychange', handleVisibilityOrHide);
      stopCameraStream();
    };
  }, [stopCameraStream]);

  useEffect(() => {
    if (cameraState === 'streaming' && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraState]);

  const handleOpenCamera = async () => {
    if (isLocked || disabled) return;
    setCameraError('');
    setUploadError('');

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setCameraError(
        'Trình duyệt hiện tại (ví dụ trình duyệt trong Zalo/Messenger) chưa hỗ trợ mở camera trực tiếp. Bạn có thể mở bằng Chrome/Safari hoặc bấm "Bỏ qua / Dùng Avatar ẩn danh" để tiếp tục ngay.'
      );
      return;
    }

    stopCameraStream();
    setCameraState('starting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 960 },
          height: { ideal: 960 },
        },
        audio: false,
      });

      if (!isMountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;
      setCameraState('streaming');
    } catch (err) {
      stopCameraStream();
      if (!isMountedRef.current) return;
      setCameraState('idle');

      const name = err?.name || '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setCameraError(
          'Quyền camera đang bị tắt. Bạn có thể bật quyền máy ảnh trong cài đặt trình duyệt, hoặc bấm "Bỏ qua / Dùng Avatar ẩn danh" để tiếp tục đăng ký bình thường.'
        );
      } else {
        setCameraError(
          'Không tìm thấy camera hoặc trình duyệt in-app đang chặn camera. Bạn vẫn có thể bấm "Bỏ qua / Dùng Avatar ẩn danh" để tiếp tục ngay.'
        );
      }
    }
  };

  const handleCaptureFrame = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setCameraError('Camera chưa sẵn sàng khung hình. Vui lòng đợi 1 giây rồi bấm Chụp.');
      return;
    }

    const srcW = video.videoWidth;
    const srcH = video.videoHeight;
    const longEdge = Math.max(srcW, srcH);
    const scale = longEdge > MAX_LONG_EDGE_PX ? MAX_LONG_EDGE_PX / longEdge : 1;
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setCameraError('Không thể xử lý khung hình ảnh.');
      return;
    }

    ctx.translate(targetW, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, targetW, targetH);

    let quality = 0.82;
    let jpegDataUrl = canvas.toDataURL('image/jpeg', quality);
    // Guarantee compressed payload < 1MB
    while (jpegDataUrl.length * 0.75 > MAX_UPLOAD_BYTES && quality > 0.45) {
      quality -= 0.12;
      jpegDataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    // Immediately stop camera tracks after capture (FR-04)
    stopCameraStream();
    setCapturedDataUrl(jpegDataUrl);
    setUploadError('');
    setCameraState('preview');
  };

  const handleConfirmUpload = async () => {
    if (!capturedDataUrl || isLocked || disabled) return;
    setUploadError('');
    setCameraState('uploading');

    const result = await uploadLivePortrait(capturedDataUrl, accessToken);
    if (!isMountedRef.current) return;

    if (!result.ok) {
      setCameraState('preview');
      setUploadError(result.message);
      return;
    }

    setCameraState('confirmed');
    if (onPortraitConfirmed) {
      onPortraitConfirmed({
        portraitPath: result.data.portraitUrl,
        previewUrl: capturedDataUrl,
      });
    }
  };

  const handleUseAnonymousAvatar = () => {
    if (isLocked || disabled) return;
    stopCameraStream();
    setCameraError('');
    setUploadError('');
    setCapturedDataUrl('');
    setCameraState('skipped');
    if (onSkipPortrait) onSkipPortrait();
  };

  const displayPreview = capturedDataUrl || portraitPreviewUrl || '';

  return (
    <Card variant="paper" padding="md" className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-eyebrow text-[#921B3D]">
            Ảnh chân dung Progressive Reveal (Tùy chọn)
          </p>
          <h3 className="font-display text-[17.5px] font-extrabold text-[#24212D] mt-0.5">
            Chụp nhanh để dễ nhận ra nhau
          </h3>
          <p className="text-[12.5px] text-[#5C5668] mt-0.5 leading-relaxed">
            Ảnh sẽ được <strong>làm mờ ở Bước 3</strong> và chỉ{' '}
            <strong>mở rõ ở Bước 5</strong> khi hai bạn chốt gặp mặt. Bạn hoàn
            toàn có thể bỏ qua và dùng Avatar ẩn danh.
          </p>
        </div>

        {isLocked ? (
          <Badge variant="verified" size="sm">
            <Lock className="w-3 h-3 shrink-0" />
            <span>Đã khóa đợt</span>
          </Badge>
        ) : cameraState === 'confirmed' && portraitPath ? (
          <Badge variant="verified" size="sm">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>Đã lưu ảnh</span>
          </Badge>
        ) : cameraState === 'skipped' ? (
          <Badge variant="lavender" size="sm">
            <EyeOff className="w-3 h-3 shrink-0" />
            <span>Dùng Avatar ẩn danh</span>
          </Badge>
        ) : (
          <Badge variant="sample" size="sm">
            Tùy chọn
          </Badge>
        )}
      </div>

      {/* Camera / Preview / Anonymous Avatar Box */}
      <div className="relative w-full max-w-[290px] mx-auto aspect-square rounded-[22px] overflow-hidden bg-[#24212D] border border-[#E8E0D9] flex items-center justify-center">
        {cameraState === 'streaming' ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover -scale-x-100"
          />
        ) : displayPreview && cameraState !== 'skipped' ? (
          <img
            src={displayPreview}
            alt="Ảnh chân dung của bạn"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="p-6 text-center space-y-2.5 text-white/85">
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#B9A5EF] via-[#F47461]/80 to-[#921B3D] border-2 border-white/80 flex items-center justify-center mx-auto shadow-md">
              {cameraState === 'starting' ? (
                <Loader2 className="w-6 h-6 animate-spin text-white" />
              ) : cameraState === 'skipped' ? (
                <UserRound className="w-6 h-6 text-[#24212D]" />
              ) : (
                <Camera className="w-6 h-6 text-[#24212D]" />
              )}
            </div>
            <p className="font-display text-[14px] font-bold">
              {cameraState === 'starting'
                ? 'Đang xin quyền mở camera...'
                : cameraState === 'skipped'
                  ? 'Đang dùng Avatar ẩn danh'
                  : 'Chưa chụp ảnh chân dung'}
            </p>
            <p className="text-[12px] text-white/75 leading-relaxed">
              {cameraState === 'skipped'
                ? 'Bạn vẫn ghép cặp, nhắn tin và chốt kèo 18 phút bình thường.'
                : 'Nén nhỏ ≤ 800px và tự tắt camera ngay sau khi chụp.'}
            </p>
          </div>
        )}
      </div>

      {cameraError ? (
        <div
          role="alert"
          className="rounded-[14px] bg-[#FEF3C7]/85 border border-[#FDE68A] px-3.5 py-3 text-[12.5px] text-[#9A4207] flex items-start gap-2 leading-relaxed"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{cameraError}</span>
        </div>
      ) : null}

      {uploadError ? (
        <div
          role="alert"
          className="rounded-[14px] bg-[#FFF1F2] border border-[#FECDD3] px-3.5 py-3 text-[12.5px] text-[#BE123C] flex items-start gap-2 leading-relaxed"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{uploadError}</span>
        </div>
      ) : null}

      {/* Controls */}
      {!isLocked ? (
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {cameraState === 'idle' || cameraState === 'skipped' ? (
            <>
              <Button
                variant="primary"
                size="sm"
                radius="lg"
                disabled={disabled}
                onClick={handleOpenCamera}
              >
                <Camera className="w-4 h-4 shrink-0" />
                <span>
                  {cameraState === 'skipped' ? 'Đổi ý · Bật camera' : 'Bật camera chụp ảnh'}
                </span>
              </Button>
              {cameraState !== 'skipped' ? (
                <Button
                  variant="outline"
                  size="sm"
                  radius="lg"
                  disabled={disabled}
                  onClick={handleUseAnonymousAvatar}
                >
                  <EyeOff className="w-4 h-4 shrink-0" />
                  <span>Bỏ qua / Dùng Avatar ẩn danh</span>
                </Button>
              ) : null}
            </>
          ) : null}

          {cameraState === 'streaming' ? (
            <>
              <Button
                variant="primary"
                size="sm"
                radius="lg"
                onClick={handleCaptureFrame}
              >
                <Camera className="w-4 h-4 shrink-0" />
                <span>Chụp ảnh</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                radius="lg"
                onClick={handleUseAnonymousAvatar}
              >
                <span>Bỏ qua</span>
              </Button>
            </>
          ) : null}

          {cameraState === 'preview' ? (
            <>
              <Button
                variant="outline"
                size="sm"
                radius="lg"
                disabled={disabled}
                onClick={handleOpenCamera}
              >
                <RefreshCw className="w-4 h-4 shrink-0" />
                <span>Chụp lại</span>
              </Button>
              <Button
                variant="primary"
                size="sm"
                radius="lg"
                disabled={disabled}
                onClick={handleConfirmUpload}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Xác nhận ảnh</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                radius="pill"
                disabled={disabled}
                onClick={handleUseAnonymousAvatar}
              >
                <span>Dùng Avatar ẩn danh</span>
              </Button>
            </>
          ) : null}

          {cameraState === 'uploading' ? (
            <Button variant="primary" size="sm" radius="lg" disabled>
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>Đang tải ảnh lên...</span>
            </Button>
          ) : null}

          {cameraState === 'confirmed' ? (
            <>
              <Button
                variant="outline"
                size="sm"
                radius="pill"
                disabled={disabled}
                onClick={handleOpenCamera}
              >
                <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                <span>Chụp lại</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                radius="pill"
                disabled={disabled}
                onClick={handleUseAnonymousAvatar}
              >
                <span>Chuyển sang Avatar ẩn danh</span>
              </Button>
            </>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}
