import { useCallback, useEffect, useState } from 'react';
import {
  Shield,
  Plus,
  RefreshCw,
  Play,
  Users,
  CheckCircle2,
  AlertCircle,
  Lock,
  LogOut,
  Camera,
  Sparkles,
  Loader2,
  ArrowLeft,
} from 'lucide-react';
import { Badge, BrandLogo, Button, Card } from './ui';
import {
  callAdminApi,
  readAdminPasscode,
  writeAdminPasscode,
} from '../utils/liveApi';

const STATUS_BADGE = {
  registration_open: { label: 'Đang mở đăng ký', variant: 'verified' },
  matching_published: { label: 'Đã công bố ghép cặp', variant: 'burgundy' },
  closed: { label: 'Đã đóng', variant: 'sample' },
};

/**
 * FR-07 Hidden Admin Console at /admin (no public link on homepage).
 * Protected server-side via ADMIN_PASSCODE.
 * Supports creating Multi-Batch sessions, watching realtime counts, and triggering
 * idempotent server-side 1-1 matching.
 */
export default function AdminDashboard() {
  const [passcode, setPasscode] = useState(() => readAdminPasscode());
  const [passcodeInput, setPasscodeInput] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authError, setAuthError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [batches, setBatches] = useState([]);
  const [actionNotice, setActionNotice] = useState('');
  const [actionError, setActionError] = useState('');

  // Create Batch form
  const [newCode, setNewCode] = useState('FTU-K65-B1');
  const [newName, setNewName] = useState('Showcase Batch 1');
  const [isCreating, setIsCreating] = useState(false);
  const [runningBatchId, setRunningBatchId] = useState('');

  const fetchBatches = useCallback(async (activePasscode, silent = false) => {
    if (!activePasscode) return;
    if (!silent) setIsLoading(true);
    setAuthError('');

    const res = await callAdminApi({ action: 'list_batches' }, activePasscode);
    if (!silent) setIsLoading(false);

    if (!res.ok) {
      if (res.status === 401) {
        writeAdminPasscode('');
        setPasscode('');
        setIsAuthenticated(false);
      }
      setAuthError(res.message);
      return;
    }

    setIsAuthenticated(true);
    setBatches(res.data.batches || []);
  }, []);

  useEffect(() => {
    if (passcode) {
      fetchBatches(passcode);
    }
  }, [passcode, fetchBatches]);

  // Auto-refresh participant counts every 4 seconds while dashboard is open
  useEffect(() => {
    if (!isAuthenticated || !passcode) return;
    const interval = setInterval(() => {
      fetchBatches(passcode, true);
    }, 4000);
    return () => clearInterval(interval);
  }, [isAuthenticated, passcode, fetchBatches]);

  const handleLogin = async (e) => {
    e.preventDefault();
    const trimmed = passcodeInput.trim();
    if (!trimmed) {
      setAuthError('Vui lòng nhập mã quản trị ADMIN_PASSCODE.');
      return;
    }
    writeAdminPasscode(trimmed);
    setPasscode(trimmed);
    await fetchBatches(trimmed);
  };

  const handleLogout = () => {
    writeAdminPasscode('');
    setPasscode('');
    setPasscodeInput('');
    setIsAuthenticated(false);
    setBatches([]);
  };

  const handleCreateBatch = async (e) => {
    e.preventDefault();
    setActionNotice('');
    setActionError('');
    setIsCreating(true);

    const res = await callAdminApi(
      {
        action: 'create_batch',
        code: newCode.trim().toUpperCase(),
        name: newName.trim(),
      },
      passcode
    );

    setIsCreating(false);
    if (!res.ok) {
      setActionError(res.message);
      return;
    }

    setActionNotice(
      `Đã tạo đợt mới "${res.data.batch.code}" (${res.data.batch.name}) — sẵn sàng mở cho sinh viên đăng ký!`
    );
    const nextNum = batches.length + 2;
    setNewCode(`FTU-K65-B${nextNum}`);
    setNewName(`Showcase Batch ${nextNum}`);
    await fetchBatches(passcode, true);
  };

  const handleRunMatching = async (batch) => {
    setActionNotice('');
    setActionError('');
    setRunningBatchId(batch.id);

    const res = await callAdminApi(
      { action: 'run_matching', batchId: batch.id },
      passcode
    );

    setRunningBatchId('');
    if (!res.ok) {
      setActionError(res.message);
      return;
    }

    setActionNotice(
      `${batch.code}: ${res.data.message || `Đã công bố ${res.data.matchCount} cặp.`}`
    );
    await fetchBatches(passcode, true);
  };

  const handleCloseBatch = async (batch) => {
    setActionNotice('');
    setActionError('');
    const nextStatus = batch.status === 'closed' ? 'registration_open' : 'closed';
    const res = await callAdminApi(
      { action: 'set_batch_status', batchId: batch.id, status: nextStatus },
      passcode
    );
    if (!res.ok) {
      setActionError(res.message);
      return;
    }
    setActionNotice(`Đã cập nhật trạng thái đợt ${batch.code} sang "${nextStatus}".`);
    await fetchBatches(passcode, true);
  };

  return (
    <div className="min-h-dvh bg-stage-paper text-[#24212D] flex flex-col">
      <header className="sticky top-0 z-30 border-b border-[#E8E0D9] bg-[#F7F2EC]/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BrandLogo variant="compact" surface="paper" showWordmark showTagline={false} />
            <Badge variant="ink" size="sm">
              <Shield className="w-3 h-3" />
              <span>BTC Admin</span>
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/"
              className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#5C5668] hover:text-[#921B3D] px-3 py-1.5 rounded-full hover:bg-[#FBF0F3] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Về trang chủ</span>
            </a>
            {isAuthenticated ? (
              <Button variant="outline" size="xs" radius="pill" onClick={handleLogout}>
                <LogOut className="w-3.5 h-3.5" />
                <span>Đăng xuất</span>
              </Button>
            ) : null}
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {!isAuthenticated ? (
          <Card variant="paper" padding="lg" className="max-w-md mx-auto space-y-5 mt-8">
            <div className="space-y-1.5">
              <p className="text-eyebrow text-[#921B3D]">Khu vực quản trị ẩn · /admin</p>
              <h1 className="font-display text-[24px] font-extrabold text-[#24212D]">
                Bảng điều khiển Showcase
              </h1>
              <p className="text-[13px] text-[#5C5668] leading-relaxed">
                Nhập <code>ADMIN_PASSCODE</code> đã cấu hình trên Vercel để tạo
                đợt ghép (Batch) và chạy thuật toán ghép cặp 1-1.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-3.5">
              <input
                type="password"
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder="Nhập ADMIN_PASSCODE..."
                className="w-full rounded-[14px] bg-[#FBF8F4] border border-[#E8E0D9] focus:bg-white focus:border-[#921B3D] focus:ring-4 focus:ring-[#921B3D]/12 px-4 py-3 text-[14.5px] font-semibold outline-none"
              />

              {authError ? (
                <div className="rounded-[12px] bg-[#FFF1F2] border border-[#FECDD3] px-3.5 py-2.5 text-[12.5px] font-semibold text-[#BE123C] flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              ) : null}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                radius="lg"
                fullWidth
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang xác thực...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>Mở bảng điều khiển</span>
                  </>
                )}
              </Button>
            </form>
          </Card>
        ) : (
          <div className="space-y-6">
            {/* Top Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-eyebrow text-[#921B3D]">Multi-Batch Live Showcase</p>
                <h1 className="font-display text-[26px] font-extrabold text-[#24212D]">
                  Điều phối ghép cặp theo đợt
                </h1>
              </div>
              <Button
                variant="outline"
                size="sm"
                radius="pill"
                onClick={() => fetchBatches(passcode)}
                disabled={isLoading}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                <span>Làm mới số liệu (tự động 4s)</span>
              </Button>
            </div>

            {actionNotice ? (
              <div className="rounded-[16px] bg-[#ECFDF3] border border-[#BBF7D0] px-4 py-3 text-[13px] font-semibold text-[#15803D] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{actionNotice}</span>
              </div>
            ) : null}

            {actionError ? (
              <div className="rounded-[16px] bg-[#FFF1F2] border border-[#FECDD3] px-4 py-3 text-[13px] font-semibold text-[#BE123C] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{actionError}</span>
              </div>
            ) : null}

            {/* 1. Create New Batch Card */}
            <Card variant="paper" padding="md" className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-[17px] font-extrabold text-[#24212D]">
                  1. Tạo đợt ghép mới (Batch)
                </h2>
                <Badge variant="lavender" size="sm">
                  Tự mở đăng ký ngay
                </Badge>
              </div>

              <form
                onSubmit={handleCreateBatch}
                className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
              >
                <div className="sm:col-span-4 space-y-1">
                  <label className="text-[12px] font-bold text-[#5C5668]">
                    Mã đợt (Batch Code)
                  </label>
                  <input
                    type="text"
                    required
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                    placeholder="VD: FTU-K65-B1"
                    className="w-full rounded-[12px] bg-[#FBF8F4] border border-[#E8E0D9] focus:bg-white focus:border-[#921B3D] px-3.5 py-2.5 text-[14px] font-bold uppercase outline-none"
                  />
                </div>

                <div className="sm:col-span-5 space-y-1">
                  <label className="text-[12px] font-bold text-[#5C5668]">
                    Tên đợt hiển thị
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="VD: Showcase Batch 1 - Sảnh B"
                    className="w-full rounded-[12px] bg-[#FBF8F4] border border-[#E8E0D9] focus:bg-white focus:border-[#921B3D] px-3.5 py-2.5 text-[14px] font-medium outline-none"
                  />
                </div>

                <div className="sm:col-span-3">
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    radius="md"
                    fullWidth
                    disabled={isCreating}
                  >
                    {isCreating ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                    <span>Tạo Batch</span>
                  </Button>
                </div>
              </form>
            </Card>

            {/* 2. Active & Past Batches List */}
            <section className="space-y-3">
              <h2 className="font-display text-[17px] font-extrabold text-[#24212D]">
                2. Danh sách đợt ghép ({batches.length})
              </h2>

              {batches.length === 0 ? (
                <Card variant="dashed" padding="lg" className="text-center text-[#5C5668]">
                  Chưa có đợt nào. Hãy tạo Batch đầu tiên ở khung trên (VD: <strong>FTU-K65-B1</strong>).
                </Card>
              ) : (
                <div className="space-y-3">
                  {batches.map((batch) => {
                    const statusInfo =
                      STATUS_BADGE[batch.status] || STATUS_BADGE.closed;
                    const isPublished = batch.status === 'matching_published';
                    const isRunning = runningBatchId === batch.id;

                    return (
                      <Card
                        key={batch.id}
                        variant="paper"
                        padding="md"
                        className="flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="space-y-2 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono font-extrabold text-[15px] px-2.5 py-0.5 rounded-lg bg-[#24212D] text-white">
                              {batch.code}
                            </span>
                            <h3 className="font-display text-[17px] font-extrabold text-[#24212D]">
                              {batch.name}
                            </h3>
                            <Badge variant={statusInfo.variant} size="sm">
                              {statusInfo.label}
                            </Badge>
                          </div>

                          <div className="flex flex-wrap items-center gap-4 text-[12.5px] font-semibold text-[#5C5668]">
                            <span className="inline-flex items-center gap-1.5">
                              <Users className="w-3.5 h-3.5 text-[#921B3D]" />
                              <span>
                                Đã vào đợt: <strong className="text-[#24212D]">{batch.stats.totalParticipants}</strong>
                              </span>
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D]" />
                              <span>
                                Đủ hồ sơ Bước 2: <strong className="text-[#24212D]">{batch.stats.readyParticipants}</strong>
                              </span>
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <Camera className="w-3.5 h-3.5 text-[#6E6878]" />
                              <span>Có ảnh: {batch.stats.withPortrait}</span>
                            </span>
                            {isPublished ? (
                              <span className="inline-flex items-center gap-1.5 text-[#921B3D]">
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>
                                  Đã ghép: <strong>{batch.stats.matchCount} cặp</strong>
                                  {batch.stats.unpairedCount > 0
                                    ? ` · ${batch.stats.unpairedCount} chưa có cặp`
                                    : ''}
                                </span>
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <Button
                            variant={isPublished ? 'soft' : 'primary'}
                            size="md"
                            radius="md"
                            disabled={isRunning || (!isPublished && batch.stats.readyParticipants < 2)}
                            onClick={() => handleRunMatching(batch)}
                          >
                            {isRunning ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Play className="w-4 h-4" />
                            )}
                            <span>
                              {isPublished
                                ? 'Đã công bố (Idempotent)'
                                : 'Chốt sổ & Chạy Ghép Cặp'}
                            </span>
                          </Button>

                          {!isPublished ? (
                            <Button
                              variant="outline"
                              size="sm"
                              radius="md"
                              onClick={() => handleCloseBatch(batch)}
                            >
                              {batch.status === 'closed' ? 'Mở lại' : 'Đóng đợt'}
                            </Button>
                          ) : null}
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
