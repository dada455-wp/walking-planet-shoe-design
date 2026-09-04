'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Check, Clipboard, KeyRound, LoaderCircle, LogIn, Plus, RefreshCw, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export type AccountInfo = {
  id: string;
  username: string;
  displayName: string;
  role: 'admin' | 'designer';
};

type AuthState = {
  user?: AccountInfo | null;
  setupRequired?: boolean;
  outerEmail?: string;
  error?: string;
};

async function authRequest(body: Record<string, unknown>) {
  const response = await fetch('/api/internal-auth', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const raw = await response.text();
  let result: AuthState = {};
  try {
    result = raw ? (JSON.parse(raw) as AuthState) : {};
  } catch {
    result = {};
  }
  if (!response.ok) throw new Error(result.error || '操作失败，请重试。');
  return result;
}

export function InternalAccessGate({ children }: { children: (account: AccountInfo) => ReactNode }) {
  const [state, setState] = useState<AuthState | null>(null);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('xzxq1');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    fetch('/api/account', { cache: 'no-store' })
      .then(async (response) => {
        const raw = await response.text();
        const result = raw ? (JSON.parse(raw) as AuthState) : {};
        if (!response.ok) throw new Error(result.error || '无法读取登录状态。');
        setState(result);
      })
      .catch((cause) => setState({ error: cause instanceof Error ? cause.message : '无法读取登录状态。' }));
  }, []);

  useEffect(() => load(), [load]);

  async function submit() {
    setError('');
    if (password.length < 6) return setError('密码至少需要 6 位。');
    if ((state?.setupRequired || mode === 'register') && password !== confirmPassword)
      return setError('两次输入的密码不一致。');
    setBusy(true);
    try {
      const action = state?.setupRequired ? 'setup' : mode;
      const result = await authRequest({ action, username, displayName, password, inviteCode });
      setState((current) => ({ ...current, user: result.user || null, setupRequired: false }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '操作失败，请重试。');
    } finally {
      setBusy(false);
    }
  }

  if (!state)
    return <main className="sf-auth-shell"><div className="sf-auth-loading"><LoaderCircle />正在进入行走星球设计工作台…</div></main>;
  if (state.user) return <>{children(state.user)}</>;

  const setup = Boolean(state.setupRequired);
  return (
    <main className="sf-auth-shell">
      <section className="sf-auth-card">
        <div className="sf-auth-brand">
          <img src="/walking-planet-logo.png" alt="行走星球 Logo" />
          <div><b>行走星球</b><span>鞋类定制设计工作台</span></div>
        </div>
        <div className="sf-auth-heading">
          <span>{setup ? '首次启用' : mode === 'login' ? '内部账号登录' : '邀请码注册'}</span>
          <h1>{setup ? '建立主管理员账号' : mode === 'login' ? '欢迎回来' : '建立你的设计账号'}</h1>
          <p>{setup ? '外层管理员身份已通过。请为 xzxq1 设置网站内部密码。' : mode === 'login' ? '使用管理员分配的网站登录名和密码。' : '输入管理员发送的一次性邀请码，自行设置登录名和密码。'}</p>
        </div>
        {state.error && <div className="sf-auth-error">{state.error}</div>}
        {!setup && (
          <div className="sf-auth-switch">
            <button className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); setError(''); }}>账号登录</button>
            <button className={mode === 'register' ? 'active' : ''} onClick={() => { setMode('register'); setError(''); setUsername(''); }}>邀请码注册</button>
          </div>
        )}
        <div className="sf-auth-fields">
          {mode === 'register' && !setup && <label><span>邀请码</span><input value={inviteCode} onChange={(event) => setInviteCode(event.target.value.toUpperCase())} placeholder="XZ-XXXX-XXXX-XXXX" autoComplete="one-time-code" /></label>}
          <label><span>登录名</span><input value={username} onChange={(event) => setUsername(event.target.value)} placeholder="例如 xzxq5" autoComplete="username" disabled={setup} /></label>
          {(mode === 'register' || setup) && <label><span>显示名称（可选）</span><input value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder="例如 李设计师" /></label>}
          <label><span>密码</span><input value={password} onChange={(event) => setPassword(event.target.value)} type="password" placeholder="至少 6 位" autoComplete={setup || mode === 'register' ? 'new-password' : 'current-password'} onKeyDown={(event) => { if (event.key === 'Enter' && mode === 'login') void submit(); }} /></label>
          {(mode === 'register' || setup) && <label><span>再次输入密码</span><input value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} type="password" placeholder="再次输入密码" autoComplete="new-password" onKeyDown={(event) => { if (event.key === 'Enter') void submit(); }} /></label>}
        </div>
        {error && <div className="sf-auth-error">{error}</div>}
        <Button className="sf-auth-submit" onClick={() => void submit()} disabled={busy}>
          {busy ? <LoaderCircle className="animate-spin" /> : setup ? <ShieldCheck /> : mode === 'login' ? <LogIn /> : <UserPlus />}
          {busy ? '正在处理…' : setup ? '建立管理员并进入' : mode === 'login' ? '登录工作台' : '注册并进入'}
        </Button>
        <small className="sf-auth-footnote">当前设备首次仍需通过网站外层身份验证；内部登录状态保存 30 天。</small>
      </section>
    </main>
  );
}

type UserRow = {
  id: string;
  username: string;
  display_name: string;
  role: 'admin' | 'designer';
  status: 'active' | 'disabled';
  created_at: string;
  last_login_at?: string;
};

export function UserManagementDialog({ open, onOpenChange, currentUserId }: { open: boolean; onOpenChange: (open: boolean) => void; currentUserId: string }) {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [newCode, setNewCode] = useState('');
  const [inviteRole, setInviteRole] = useState<'admin' | 'designer'>('designer');
  const [resetTarget, setResetTarget] = useState<UserRow | null>(null);
  const [newPassword, setNewPassword] = useState('');

  const load = useCallback(async () => {
    const response = await fetch('/api/admin/users', { cache: 'no-store' });
    const result = (await response.json()) as { users?: UserRow[]; error?: string };
    if (!response.ok) throw new Error(result.error || '无法读取用户列表。');
    setUsers(result.users || []);
  }, []);

  useEffect(() => {
    if (open) void load().catch((error) => setMessage(error.message));
  }, [open, load]);

  async function createInvite() {
    setBusy(true); setMessage(''); setNewCode('');
    try {
      const response = await fetch('/api/admin/users', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ role: inviteRole }) });
      const result = (await response.json()) as { code?: string; error?: string };
      if (!response.ok || !result.code) throw new Error(result.error || '邀请码生成失败。');
      setNewCode(result.code);
      setMessage('邀请码已生成，30 天内可使用一次。');
    } catch (error) { setMessage(error instanceof Error ? error.message : '邀请码生成失败。'); }
    finally { setBusy(false); }
  }

  async function updateUser(body: Record<string, unknown>) {
    setBusy(true); setMessage('');
    try {
      const response = await fetch('/api/admin/users', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error || '操作失败。');
      setMessage('用户信息已更新。');
      await load();
    } catch (error) { setMessage(error instanceof Error ? error.message : '操作失败。'); }
    finally { setBusy(false); }
  }

  async function copyCode() {
    await navigator.clipboard.writeText(newCode);
    setMessage('邀请码已复制。');
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sf4-dialog sf-user-dialog">
        <DialogHeader><DialogTitle>内部用户管理</DialogTitle><DialogDescription>生成邀请码、查看用户、停用账号或重置密码。邀请码仅在生成时显示一次。</DialogDescription></DialogHeader>
        <section className="sf-user-invite">
          <div><h3><UserPlus />生成邀请码</h3><p>新用户使用邀请码自行设置登录名和密码。</p></div>
          <select value={inviteRole} onChange={(event) => setInviteRole(event.target.value as 'admin' | 'designer')}><option value="designer">普通设计师</option><option value="admin">管理员</option></select>
          <Button onClick={() => void createInvite()} disabled={busy}><Plus />生成</Button>
        </section>
        {newCode && <div className="sf-user-code"><span>{newCode}</span><Button variant="outline" onClick={() => void copyCode()}><Clipboard />复制</Button></div>}
        <section className="sf-user-list">
          <div className="sf-user-list-title"><h3><Users />现有用户 <span>{users.length}/10</span></h3><Button variant="outline" size="sm" onClick={() => void load()}><RefreshCw />刷新</Button></div>
          {users.map((user) => <article key={user.id}>
            <div className="sf-user-avatar">{user.username.slice(0, 1).toUpperCase()}</div>
            <div className="sf-user-info"><b>{user.display_name || user.username}</b><span>@{user.username} · {user.role === 'admin' ? '管理员' : '普通设计师'}</span></div>
            <em className={user.status}>{user.status === 'active' ? '正常' : '已停用'}</em>
            <Button variant="outline" size="sm" onClick={() => { setResetTarget(user); setNewPassword(''); }}><KeyRound />重置密码</Button>
            <Button variant="outline" size="sm" disabled={user.id === currentUserId || busy} onClick={() => void updateUser({ action: 'status', id: user.id, status: user.status === 'active' ? 'disabled' : 'active' })}>{user.status === 'active' ? '停用' : '启用'}</Button>
          </article>)}
        </section>
        {message && <div className="sf-user-message"><Check />{message}</div>}
        <DialogFooter><Button onClick={() => onOpenChange(false)}>完成</Button></DialogFooter>
      </DialogContent>
      <Dialog open={Boolean(resetTarget)} onOpenChange={(value) => { if (!value) setResetTarget(null); }}>
        <DialogContent className="sf4-dialog sf-password-dialog"><DialogHeader><DialogTitle>重置 {resetTarget?.username} 的密码</DialogTitle><DialogDescription>保存后，该用户其他已登录设备会退出。</DialogDescription></DialogHeader><label className="sf-password-field"><span>新密码</span><input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="至少 6 位" /></label><DialogFooter><Button variant="outline" onClick={() => setResetTarget(null)}>取消</Button><Button disabled={busy || newPassword.length < 6} onClick={() => { if (resetTarget) void updateUser({ action: 'reset_password', id: resetTarget.id, password: newPassword }).then(() => setResetTarget(null)); }}>保存新密码</Button></DialogFooter></DialogContent>
      </Dialog>
    </Dialog>
  );
}

export async function logoutInternalAccount() {
  await authRequest({ action: 'logout' });
  window.location.reload();
}
