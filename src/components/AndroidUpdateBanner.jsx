import React, { useEffect, useState } from 'react';
import { Download, RefreshCw, X, Smartphone } from 'lucide-react';

const REPO_OWNER = 'krishna977047-hub';
const REPO_NAME = 'jj-plast-works-releases';

function compareSemver(a = '0.0.0', b = '0.0.0') {
  const pa = String(a).replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b).replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    if ((pa[i] || 0) > (pb[i] || 0)) return 1;
    if ((pa[i] || 0) < (pb[i] || 0)) return -1;
  }
  return 0;
}

export default function AndroidUpdateBanner({ currentVersion = '3.9.0', isElectronEnv = false }) {
  const [release, setRelease] = useState(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let active = true;
    async function checkLatest() {
      try {
        const res = await fetch(`https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/releases/latest`, {
          headers: { Accept: 'application/vnd.github+json' },
        });
        if (!res.ok) return;
        const data = await res.json();
        const latestVer = String(data.tag_name || '').replace(/^v/i, '');
        if (!latestVer || compareSemver(latestVer, currentVersion) <= 0) return;

        const assets = Array.isArray(data.assets) ? data.assets : [];
        const apkAsset = assets.find((a) => /\.apk$/i.test(a.name || ''));
        const exeAsset = assets.find((a) => /\.exe$/i.test(a.name || ''));

        if (active) {
          setRelease({
            version: latestVer,
            apkUrl: apkAsset?.browser_download_url || '',
            exeUrl: exeAsset?.browser_download_url || '',
            releaseUrl: data.html_url || `https://github.com/${REPO_OWNER}/${REPO_NAME}/releases/latest`,
          });
        }
      } catch {
        // Offline or rate-limited — stay silent
      }
    }

    const timer = setTimeout(checkLatest, 2500);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [currentVersion]);

  if (!release || dismissed) return null;

  const targetUrl = isElectronEnv
    ? (release.exeUrl || release.releaseUrl)
    : (release.apkUrl || release.releaseUrl);
  const btnLabel = isElectronEnv ? `Download v${release.version}` : `Download v${release.version} APK`;

  return (
    <div className="no-print mx-3 sm:mx-6 mt-2.5 px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-300 border-2 border-amber-600/60 shadow-sm flex flex-wrap items-center justify-between gap-2 text-stone-950">
      <div className="flex items-center gap-2 min-w-0">
        <span className="w-7 h-7 rounded-xl bg-stone-950 text-amber-300 flex items-center justify-center shrink-0">
          {isElectronEnv ? <RefreshCw className="w-3.5 h-3.5" /> : <Smartphone className="w-3.5 h-3.5" />}
        </span>
        <div className="min-w-0">
          <p className="text-xs font-black leading-tight truncate">
            Naya Update v{release.version} Available Hai!
          </p>
          <p className="text-[10px] font-semibold text-stone-800 truncate">
            Current: v{currentVersion} • Direct download karke install karein (Cloud data safe rahega).
          </p>
        </div>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <a
          href={targetUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="px-3 py-1.5 rounded-xl bg-stone-950 hover:bg-stone-800 text-amber-300 font-extrabold text-xs flex items-center gap-1.5 shadow"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{btnLabel}</span>
        </a>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="p-1.5 rounded-lg bg-white/70 hover:bg-white text-stone-800"
          aria-label="Dismiss Update Banner"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
