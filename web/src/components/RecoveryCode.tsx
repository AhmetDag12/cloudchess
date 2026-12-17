import { uiText } from '../i18n/language.ts';
import { useEffect, useRef, useState } from 'react';
import { copyToClipboard } from '../utils/chessHelpers';

export function RecoveryCode({ code }: { code: string }) {
  const [notice, setNotice] = useState('');
  return <div className="grid gap-3 mt-3 text-sm">
    <p>{uiText("Bu kod yalnızca bir kez gösterilir. Şifreni unutursan kullanıcı adınla birlikte bu kodu kullan. Güvenli bir yere kaydet ve kimseyle paylaşma.", "This code appears only once. Use it with your username if you forget your password. Store it somewhere safe and keep it private.")}</p>
    <code className="rounded-xl p-3 bg-zemin break-all select-all">{code}</code>
    <button type="button" className="btn-tok btn-ikincil" onClick={async () =>
      setNotice(await copyToClipboard(code) ? uiText("Kod kopyalandı.", "Code copied.") : uiText("Kodu seçip elle kopyala.", "Select the code and copy it manually."))
    }>{uiText("Kodu kopyala", "Copy code")}</button>
    {notice && <p role="status">{notice}</p>}
  </div>;
}

export function RecoveryDialog({ code, loginName, onDismiss }: {
  code: string; loginName: string; onDismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return <dialog ref={dialog} aria-labelledby="recovery-title" onCancel={onDismiss}
    className="m-auto w-[92vw] max-w-sm rounded-2xl bg-yuzey text-metin border border-cizgi p-5 backdrop:bg-black/75">
    <h2 id="recovery-title" className="text-lg font-bold">{uiText("Kurtarma kodunu sakla", "Save your recovery code")}</h2>
    <p className="mt-2 text-sm">{uiText("Kullanıcı adı", "Username")} <strong>{loginName}</strong></p>
    <RecoveryCode code={code} />
    <button type="button" className="btn-tok btn-tok-ana w-full mt-4" onClick={onDismiss}>{uiText("Kaydettim, devam et", "I saved it, continue")}</button>
  </dialog>;
}
