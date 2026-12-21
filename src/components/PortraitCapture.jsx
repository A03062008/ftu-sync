import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Loader2,
  Lock,
} from 'lucide-react';
import { Badge, Button, Card } from './ui';
import { uploadLivePortrait } from '../utils/liveApi';
import { LIVE_CONSENT_TEXT } from '../utils/liveValidation';

const MAX_LONG_EDGE_PX = 1024;
const JPEG_QUALITY = 0.86;

/**
 * FR-03 Live Portrait Capture component.
 * - Uses getUserMedia ONLY when the user clicks to open camera.
 * - Strictly forbids file/gallery uploads (camera capture only).
 * - Resizes long edge <= 1024px JPEG, stops MediaStream immediately after capture,
 *   page hide, navigation, or unmount.
 */
export default function PortraitCapture({
  portraitPath,
  portraitPreviewUrl,
  onPortraitConfirmed,
  onPortraitCleared,
  consentAccepted,
  setConsentAccepted,
  isLocked = false,
  disabled = false,
}) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const isMountedRef = useRef(true);

  const [cameraState, setCameraState] = useState(
    portraitPath ? 'confirmed' : 'idle'
  ); // 'idle' | 'starting' | 'streaming' | 'preview' | 'uploading' | 'confirmed'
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

  // Sync preview if restored from /api/live/me signed URL
  useEffect(() => {
    if (portraitPreviewUrl && !capturedDataUrl) {
      setCapturedDataUrl(portraitPreviewUrl);
    }
    if (portraitPath && cameraState === 'idle') {
      setCameraState('confirmed');
    }
  }, [portraitPreviewUrl, portraitPath, capturedDataUrl, cameraState]);

  // Always turn off camera LED when leaving tab, hiding page, or unmounting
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

  // Attach MediaStream once video element is mounted in 'streaming' state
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
        'Trình duyệt hiện tại không hỗ trợ camera trực tiếp. Vui lòng mở link bằng Chrome (Android/Desktop) hoặc Safari (iOS) qua HTTPS để chụp ảnh.'
      );
      return;
    }

    stopCameraStream();
    setCameraState('starting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 1280 },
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
          'Bạn đã từ chối quyền camera. Hãy bấm biểu tượng ổ khóa / cài đặt trang web trên thanh địa chỉ, cho phép quyền Máy ảnh rồi bấm "Thử mở lại camera". Không thể hoàn tất đăng ký Live khi chưa có ảnh chụp.'
        );
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setCameraError(
          'Không tìm thấy camera trên thiết bị này. Vui lòng dùng điện thoại hoặc máy tính có webcam để chụp ảnh trực tiếp.'
        );
      } else {
        setCameraError(
          'Không thể mở camera lúc này (camera có thể đang được ứng dụng khác sử dụng). Hãy đóng ứng dụng khác và thử lại.'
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
      setCameraError('Trình duyệt không thể xử lý khung hình ảnh.');
      return;
    }

    // Mirror horizontally to match natural front-camera preview
    ctx.translate(targetW, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, targetW, targetH);

    const jpegDataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);

    // Immediately stop camera stream after capturing frame (FR-03 / AT-19)
    stopCameraStream();
    setCapturedDataUrl(jpegDataUrl);
    setUploadError('');
    setCameraState('preview');
  };

  const handleRetake = () => {
    if (isLocked || disabled) return;
    setUploadError('');
    setCapturedDataUrl('');
    if (onPortraitCleared) onPortraitCleared();
    handleOpenCamera();
  };

  const handleConfirmUpload = async () => {
    if (!capturedDataUrl || isLocked || disabled) return;
    setUploadError('');
    setCameraState('uploading');

    const result = await uploadLivePortrait(capturedDataUrl);
    if (!isMountedRef.current) return;

    if (!result.ok) {
      setCameraState('preview');
      setUploadError(result.message);
      return;
    }

    setCameraState('confirmed');
    if (onPortraitConfirmed) {
      onPortraitConfirmed({
        portraitPath: result.data.portraitPath,
        previewUrl: capturedDataUrl,
      });
    }
  };

  const displayPreview = capturedDataUrl || portraitPreviewUrl || '';

  return (
    <Card variant="paper" padding="md" className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-eyebrow text-[#921B3D]">
            Ảnh chân dung Live Showcase (Bắt buộc)
          </p>
          <h3 className="font-display text-[17.5px] font-extrabold text-[#24212D] mt-0.5">
            Chụp trực tiếp bằng camera
          </h3>
          <p className="text-[12.5px] text-[#5C5668] mt-0.5 leading-relaxed">
            Không nhận ảnh tải từ thư viện. Ở Lớp 1–2 ảnh vẫn ẩn mờ; ảnh rõ chỉ
            hiện ở Lớp 3 khi cả hai đồng ý giữ liên lạc.
          </p>
        </div>

        {isLocked ? (
          <Badge variant="verified" size="sm">
            <Lock className="w-3 h-3 shrink-0" />
            <span>Đã khóa ảnh</span>
          </Badge>
        ) : cameraState === 'confirmed' && portraitPath ? (
          <Badge variant="verified" size="sm">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>Đã xác nhận ảnh</span>
          </Badge>
        ) : (
          <Badge variant="burgundy" size="sm">
            Camera trực tiếp
          </Badge>
        )}
      </div>

      {/* Camera / Preview Frame */}
      <div className="relative w-full max-w-[320px] mx-auto aspect-square rounded-[22px] overflow-hidden bg-[#24212D] border border-[#E8E0D9] flex items-center justify-center">
        {cameraState === 'streaming' ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover -scale-x-100"
          />
        ) : displayPreview ? (
          <img
            src={displayPreview}
            alt="Ảnh chân dung của bạn"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="p-6 text-center space-y-2.5 text-white/85">
            <div className="w-14 h-14 rounded-full bg-white/12 border border-white/20 flex items-center justify-center mx-auto">
              {cameraState === 'starting' ? (
                <Loader2 className="w-6 h-6 animate-spin text-[#F47461]" />
              ) : (
                <Camera className="w-6 h-6 text-[#F47461]" />
              )}
            </div>
            <p className="font-display text-[14px] font-bold">
              {cameraState === 'starting'
                ? 'Đang xin quyền mở camera...'
                : 'Chưa chụp ảnh chân dung'}
            </p>
            <p className="text-[12px] text-white/70 leading-relaxed">
              Camera chỉ bật khi bạn bấm nút bên dưới và tắt ngay sau khi chụp.
            </p>
          </div>
        )}
      </div>

      {/* Camera / Permission / Upload Error Messages */}
      {cameraError ? (
        <div
          role="alert"
          className="rounded-[14px] bg-[#FFF1F2] border border-[#FECDD3] px-3.5 py-3 text-[12.5px] text-[#BE123C] flex items-start gap-2 leading-relaxed"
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

      {/* Action Controls (hidden when locked) */}
      {!isLocked ? (
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {cameraState === 'idle' ? (
            <Button
              variant="primary"
              size="md"
              radius="lg"
              disabled={disabled}
              onClick={handleOpenCamera}
            >
              <Camera className="w-4 h-4 shrink-0" />
              <span>
                {cameraError ? 'Thử mở lại camera' : 'Mở camera để chụp'}
              </span>
            </Button>
          ) : null}

          {cameraState === 'streaming' ? (
            <>
              <Button
                variant="primary"
                size="md"
                radius="lg"
                onClick={handleCaptureFrame}
              >
                <Camera className="w-4 h-4 shrink-0" />
                <span>Chụp ảnh</span>
              </Button>
              <Button
                variant="outline"
                size="md"
                radius="lg"
                onClick={() => {
                  stopCameraStream();
                  setCameraState(portraitPath ? 'confirmed' : 'idle');
                }}
              >
                <span>Tắt camera</span>
              </Button>
            </>
          ) : null}

          {cameraState === 'preview' ? (
            <>
              <Button
                variant="outline"
                size="md"
                radius="lg"
                disabled={disabled}
                onClick={handleRetake}
              >
                <RefreshCw className="w-4 h-4 shrink-0" />
                <span>Chụp lại</span>
              </Button>
              <Button
                variant="primary"
                size="md"
                radius="lg"
                disabled={disabled}
                onClick={handleConfirmUpload}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Xác nhận ảnh này</span>
              </Button>
            </>
          ) : null}

          {cameraState === 'uploading' ? (
            <Button variant="primary" size="md" radius="lg" disabled>
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>Đang lưu ảnh riêng tư...</span>
            </Button>
          ) : null}

          {cameraState === 'confirmed' ? (
            <Button
              variant="outline"
              size="sm"
              radius="pill"
              disabled={disabled}
              onClick={handleRetake}
            >
              <RefreshCw className="w-3.5 h-3.5 shrink-0" />
              <span>Chụp lại ảnh khác</span>
            </Button>
          ) : null}
        </div>
      ) : null}

      {/* Mandatory Privacy Consent Checkbox (FR-03) */}
      <label
        className={`flex items-start gap-3 rounded-[16px] border p-3.5 text-[12.5px] leading-relaxed transition-colors ${
          consentAccepted
            ? 'bg-[#ECFDF3]/75 border-[#BBF7D0] text-[#24212D]'
            : 'bg-[#FBF8F4] border-[#E8E0D9] text-[#5C5668]'
        } ${isLocked ? 'cursor-default' : 'cursor-pointer'}`}
      >
        <input
          type="checkbox"
          checked={Boolean(consentAccepted)}
          disabled={isLocked || disabled}
          onChange={(e) => setConsentAccepted && setConsentAccepted(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded accent-[#921B3D] shrink-0 cursor-pointer disabled:cursor-default"
        />
        <span className="space-y-1">
          <span className="font-semibold text-[#24212D] inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#921B3D] shrink-0" />
            <span>Đồng ý sử dụng ảnh cho Live Showcase</span>
          </span>
          <span className="block">{LIVE_CONSENT_TEXT}</span>
        </span>
      </label>
    </Card>
  );
}
