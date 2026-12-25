import { useId } from "react";

/* Real-looking app & platform icons, hand-drawn as inline SVG (no image files). */

export type AppIconName =
  | "whatsapp" | "youtube" | "instagram" | "gmail" | "maps" | "spotify"
  | "camera" | "photos" | "phone" | "messages" | "chrome" | "settings"
  | "github" | "amazon" | "telegram" | "netflix" | "google" | "calendar"
  | "facebook" | "linkedin" | "chatgpt" | "drive" | "x";

export type PlatformIconName = "mac" | "iphone" | "android" | "windows" | "web" | "linux";

const PHONE_PATH =
  "M5 4h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 6a2 2 0 0 1 2-2z";

const APPLE_PATH =
  "M33.2 25.8c.1-4 3.3-5.9 3.4-6-1.9-2.7-4.7-3.1-5.7-3.1-2.4-.2-4.7 1.4-5.9 1.4-1.2 0-3.1-1.4-5.1-1.4-2.6.1-5 1.5-6.4 3.9-2.7 4.7-.7 11.7 1.9 15.5 1.3 1.9 2.8 3.9 4.8 3.8 1.9-.1 2.7-1.3 5-1.3s3 1.3 5 1.2c2.1 0 3.4-1.9 4.7-3.8 1.5-2.1 2.1-4.2 2.1-4.3 0 0-4-1.6-3.8-5.9zM28.6 13.6c1-1.2 1.7-2.9 1.5-4.6-1.4.1-3.2 1-4.2 2.2-.9 1.1-1.7 2.8-1.5 4.5 1.6.1 3.2-.8 4.2-2.1z";

function Bg({ fill }: { fill: string }) {
  return <rect x="1" y="1" width="46" height="46" rx="11" fill={fill} />;
}

function AppGlyph({ name, uid }: { name: AppIconName; uid: string }) {
  switch (name) {
    case "whatsapp":
      return (
        <>
          <defs>
            <linearGradient id={`${uid}-wa`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#2fe06f" />
              <stop offset="100%" stopColor="#128c7e" />
            </linearGradient>
          </defs>
          <Bg fill={`url(#${uid}-wa)`} />
          <path d="M24 9a15 15 0 0 0-12.8 22.6L9 39.5l8.1-2.1A15 15 0 1 0 24 9z" fill="#ffffff" />
          <g transform="translate(15.6 15.6) scale(0.72)">
            <path d={PHONE_PATH} fill="#1fa855" />
          </g>
        </>
      );
    case "youtube":
      return (
        <>
          <Bg fill="#ffffff" />
          <rect x="7" y="13" width="34" height="22" rx="6" fill="#ff0000" />
          <path d="M21 18.5v11l9.5-5.5z" fill="#ffffff" />
        </>
      );
    case "instagram":
      return (
        <>
          <defs>
            <linearGradient id={`${uid}-ig`} x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="#feda75" />
              <stop offset="35%" stopColor="#fa7e1e" />
              <stop offset="65%" stopColor="#d62976" />
              <stop offset="100%" stopColor="#4f5bd5" />
            </linearGradient>
          </defs>
          <Bg fill={`url(#${uid}-ig)`} />
          <rect x="12" y="12" width="24" height="24" rx="7" fill="none" stroke="#ffffff" strokeWidth="2.6" />
          <circle cx="24" cy="24" r="5.6" fill="none" stroke="#ffffff" strokeWidth="2.6" />
          <circle cx="31.6" cy="16.4" r="1.9" fill="#ffffff" />
        </>
      );
    case "gmail":
      return (
        <>
          <Bg fill="#ffffff" />
          <path d="M10 36V15.5L24 26l14-10.5V36h-6.5V24.8L24 30.4l-7.5-5.6V36z" fill="#ea4335" />
          <path d="M10 36V15.5l6.5 4.9V36z" fill="#4285f4" />
          <path d="M38 36V15.5l-6.5 4.9V36z" fill="#fbbc04" />
          <path d="M10 15.5 24 26l14-10.5-3.2-2.4L24 21.2 13.2 13.1z" fill="#34a853" opacity="0.0" />
          <path d="M13.2 13.1 24 21.2l10.8-8.1 3.2 2.4L24 26 10 15.5z" fill="#ea4335" />
        </>
      );
    case "maps":
      return (
        <>
          <Bg fill="#e8f0e4" />
          <path d="M1 34c8-3 12 2 20-1s14-6 26-4v18H1z" fill="#c8e6c9" />
          <path d="M1 14c10 2 16-4 26-2 8 1.6 14 0 20-2v10c-8 3-14 1-22 3S10 27 1 25z" fill="#fef3c7" />
          <path d="M6 47 20 20l6 4L16 47z" fill="#ffffff" opacity="0.9" />
          <path d="M1 30c12-1 22-6 46-8" stroke="#ffffff" strokeWidth="3.4" fill="none" />
          <path d="M24 6c6.6 0 12 5.2 12 11.6C36 26 24 38 24 38S12 26 12 17.6C12 11.2 17.4 6 24 6z" fill="#ea4335" />
          <circle cx="24" cy="17.6" r="5" fill="#ffffff" />
          <circle cx="24" cy="17.6" r="2.6" fill="#b3261e" />
        </>
      );
    case "spotify":
      return (
        <>
          <Bg fill="#121212" />
          <circle cx="24" cy="24" r="16" fill="#1db954" />
          <path d="M15.5 20.2c5.8-1.7 12-1.2 17.2 1.4" stroke="#121212" strokeWidth="2.9" strokeLinecap="round" fill="none" />
          <path d="M16.6 25c4.9-1.4 10.1-1 14.5 1.2" stroke="#121212" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <path d="M17.7 29.6c4-1.1 8.2-.8 11.8 1" stroke="#121212" strokeWidth="2.1" strokeLinecap="round" fill="none" />
        </>
      );
    case "camera":
      return (
        <>
          <defs>
            <linearGradient id={`${uid}-cam`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f3f4f6" />
              <stop offset="100%" stopColor="#c9ccd1" />
            </linearGradient>
          </defs>
          <Bg fill={`url(#${uid}-cam)`} />
          <rect x="8" y="16" width="32" height="21" rx="5" fill="#3a3a3c" />
          <rect x="18" y="12" width="12" height="6" rx="2.4" fill="#3a3a3c" />
          <circle cx="24" cy="26.5" r="7.4" fill="#1c1c1e" stroke="#8e8e93" strokeWidth="1.6" />
          <circle cx="24" cy="26.5" r="3.6" fill="#2f4b7c" />
          <circle cx="22.6" cy="25" r="1.3" fill="#bcd7ff" />
          <circle cx="35" cy="20.6" r="1.7" fill="#ffd60a" />
        </>
      );
    case "photos": {
      const colors = ["#ea4335", "#f9ab00", "#34a853", "#4285f4"];
      return (
        <>
          <Bg fill="#ffffff" />
          {Array.from({ length: 8 }, (_, i) => (
            <path key={i} d="M24 24c-2.6-4.4-2.2-10.4 0-15 2.2 4.6 2.6 10.6 0 15z"
              fill={colors[i % 4]} opacity="0.92" transform={`rotate(${i * 45} 24 24)`} />
          ))}
        </>
      );
    }
    case "phone":
      return (
        <>
          <defs>
            <linearGradient id={`${uid}-ph`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#67d96b" />
              <stop offset="100%" stopColor="#1faa3c" />
            </linearGradient>
          </defs>
          <Bg fill={`url(#${uid}-ph)`} />
          <g transform="translate(10.5 10.5) scale(1.14)">
            <path d={PHONE_PATH} fill="#ffffff" />
          </g>
        </>
      );
    case "messages":
      return (
        <>
          <defs>
            <linearGradient id={`${uid}-msg`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#3b82f6" />
              <stop offset="100%" stopColor="#1a56db" />
            </linearGradient>
          </defs>
          <Bg fill="#ffffff" />
          <path d="M24 8a15 13.5 0 1 0 9.4 23.9L39 38l-1.9-6.2A13.5 13.5 0 0 0 24 8z" fill={`url(#${uid}-msg)`} />
          <circle cx="17" cy="21.5" r="2.1" fill="#ffffff" />
          <circle cx="24" cy="21.5" r="2.1" fill="#ffffff" />
          <circle cx="31" cy="21.5" r="2.1" fill="#ffffff" />
        </>
      );
    case "chrome":
      return (
        <>
          <Bg fill="#ffffff" />
          <circle cx="24" cy="24" r="15.5" fill="none" stroke="#ea4335" strokeWidth="8.6"
            strokeDasharray="31.5 66" transform="rotate(-90 24 24)" />
          <circle cx="24" cy="24" r="15.5" fill="none" stroke="#fbbc04" strokeWidth="8.6"
            strokeDasharray="31.5 66" transform="rotate(30 24 24)" />
          <circle cx="24" cy="24" r="15.5" fill="none" stroke="#34a853" strokeWidth="8.6"
            strokeDasharray="31.5 66" transform="rotate(150 24 24)" />
          <circle cx="24" cy="24" r="10.6" fill="#ffffff" />
          <circle cx="24" cy="24" r="8.6" fill="#4285f4" />
        </>
      );
    case "settings":
      return (
        <>
          <defs>
            <linearGradient id={`${uid}-set`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e5e7eb" />
              <stop offset="100%" stopColor="#9ca3af" />
            </linearGradient>
          </defs>
          <Bg fill={`url(#${uid}-set)`} />
          {Array.from({ length: 8 }, (_, i) => (
            <rect key={i} x="21.4" y="6.5" width="5.2" height="10" rx="2.2" fill="#4b5563"
              transform={`rotate(${i * 45} 24 24)`} />
          ))}
          <circle cx="24" cy="24" r="11.5" fill="#4b5563" />
          <circle cx="24" cy="24" r="5.2" fill="#d1d5db" />
        </>
      );
    case "github":
      return (
        <>
          <Bg fill="#0d1117" />
          <path d="M15 13l4.5 3.2a15 15 0 0 1 9 0L33 13c1.4 3.4 1.2 6.6.2 9.4A11.5 11.5 0 0 1 35 30c0 4-3.4 6-8.2 6.4-.8.2-1.1-.3-1.1-.8v-3.3c0-1.2-.4-2-1-2.4 3.4-.4 7-1.7 7-7.5 0-1.7-.6-3-1.6-4.1.2-.4.7-2-.1-4.1 0 0-1.3-.4-4.2 1.6a14.6 14.6 0 0 0-7.6 0c-2.9-2-4.2-1.6-4.2-1.6-.8 2.1-.3 3.7-.1 4.1-1 1.1-1.6 2.4-1.6 4.1 0 5.8 3.6 7.1 7 7.5-.4.4-.8 1-1 1.9-.9.4-3.1 1-4.5-1.3-.6-1-1.6-1.7-2.6-1.8-.2 0-.9 0-.6.4.2.2.5.4.8.8.7.8.9 2.7 2.4 3.6 1.2.8 3 .8 3.8.6v2.6c0 .5-.3 1-1.1.8C16.4 36 13 34 13 30a11.5 11.5 0 0 1 1.8-7.6C13.8 19.6 13.6 16.4 15 13z" fill="#ffffff" />
        </>
      );
    case "amazon":
      return (
        <>
          <Bg fill="#ffffff" />
          <text x="24" y="31" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="27" fontWeight="700" fill="#131921">a</text>
          <path d="M11 34.5c8.5 5 17.5 5 26 0" stroke="#ff9900" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          <path d="M34.6 31.4l3.4 2.6-4 .9z" fill="#ff9900" />
        </>
      );
    case "telegram":
      return (
        <>
          <defs>
            <linearGradient id={`${uid}-tg`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#37aee2" />
              <stop offset="100%" stopColor="#1e96c8" />
            </linearGradient>
          </defs>
          <Bg fill={`url(#${uid}-tg)`} />
          <path d="M38.5 11.5 10.8 22.2c-1.9.8-1.8 2 .2 2.6l7 2.2 2.7 8.4c.3 1 1.7 1.4 2.6.6l3.9-3.7 7.3 5.4c1.3 1 3 .2 3.4-1.4l4.7-22.4c.4-1.9-1.4-3.3-4.1-2.4zM17.6 26.4l16.9-10.7c.8-.5 1.6.6.9 1.2L21 29.6l-.6 5.4z" fill="#ffffff" />
        </>
      );
    case "netflix":
      return (
        <>
          <Bg fill="#141414" />
          <path d="M16 8h6.4l4 17.4V8H33v32h-6.4l-4-17.4V40H16z" fill="#e50914" />
          <path d="M16 8h6.4l4 17.4V40h-3.8z" fill="#b00610" />
        </>
      );
    case "google":
      return (
        <>
          <Bg fill="#ffffff" />
          <path d="M38.6 24.6c0-1.6-.1-3.1-.4-4.6H24v8.7h8.2a7 7 0 0 1-3 4.6v3.8h4.9c2.9-2.7 4.5-6.6 4.5-12.5z" fill="#4285f4" />
          <path d="M24 39c4.1 0 7.5-1.4 10-3.7l-4.9-3.8c-1.3.9-3.1 1.5-5.1 1.5-3.9 0-7.3-2.7-8.5-6.2h-5v3.9A15 15 0 0 0 24 39z" fill="#34a853" />
          <path d="M15.5 26.8a9 9 0 0 1 0-5.6v-3.9h-5a15 15 0 0 0 0 13.4z" fill="#fbbc04" />
          <path d="M24 15c2.3 0 4.4.8 6 2.3l4.5-4.5A15 15 0 0 0 10.5 17.3l5 3.9C16.7 17.7 20.1 15 24 15z" fill="#ea4335" />
        </>
      );
    case "calendar":
      return (
        <>
          <Bg fill="#ffffff" />
          <text x="24" y="17" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="8.5" fontWeight="700" letterSpacing="1.5" fill="#ff3b30">FRI</text>
          <text x="24" y="39" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="23" fontWeight="400" fill="#1c1c1e">25</text>
        </>
      );
    case "facebook":
      return (
        <>
          <Bg fill="#1877f2" />
          <path d="M31.5 40V26.5h4.6l.7-5.4h-5.3v-3.4c0-1.6.5-2.7 2.8-2.7h2.6V10.2c-.5-.1-2-.2-3.8-.2-3.8 0-6.4 2.3-6.4 6.5v4.6h-4.3v5.4h4.3V40z" fill="#ffffff" />
        </>
      );
    case "linkedin":
      return (
        <>
          <Bg fill="#0a66c2" />
          <text x="24" y="34" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="22" fontWeight="700" fill="#ffffff">in</text>
        </>
      );
    case "chatgpt":
      return (
        <>
          <Bg fill="#10a37f" />
          {Array.from({ length: 6 }, (_, i) => (
            <rect key={i} x="19" y="10" width="10" height="19" rx="5" fill="none"
              stroke="#ffffff" strokeWidth="2.4" transform={`rotate(${i * 60} 24 24)`} />
          ))}
        </>
      );
    case "drive":
      return (
        <>
          <Bg fill="#ffffff" />
          <path d="M17.5 10h13L42 30h-13z" fill="#fbbc04" />
          <path d="M17.5 10 6 30l6.5 11L24 21z" fill="#34a853" />
          <path d="M12.5 41h23L42 30H19z" fill="#4285f4" />
        </>
      );
    case "x":
      return (
        <>
          <Bg fill="#000000" />
          <path d="M13 10h6.2l6 8.4L32.4 10H37l-9.6 12.6L37.6 38h-6.2l-6.6-9.2L17 38h-4.6l10.2-13.4z" fill="#ffffff" />
        </>
      );
  }
}

export function AppIcon({ name, size = 48, className }: { name: AppIconName; size?: number; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true"
      style={{ filter: "drop-shadow(0 2px 5px rgba(0,0,0,0.35))", flexShrink: 0 }}>
      <AppGlyph name={name} uid={uid} />
    </svg>
  );
}

function PlatformGlyph({ platform, uid }: { platform: PlatformIconName; uid: string }) {
  switch (platform) {
    case "mac":
      return (
        <>
          <defs>
            <linearGradient id={`${uid}-mac`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3a3a3c" />
              <stop offset="100%" stopColor="#000000" />
            </linearGradient>
          </defs>
          <Bg fill={`url(#${uid}-mac)`} />
          <path d={APPLE_PATH} fill="#ffffff" />
        </>
      );
    case "iphone":
      return (
        <>
          <Bg fill="#1c1c1e" />
          <rect x="14" y="4" width="20" height="40" rx="5.5" fill="#000000" stroke="#636366" strokeWidth="1.6" />
          <rect x="20" y="7.4" width="8" height="2.6" rx="1.3" fill="#2c2c2e" />
          <g transform="translate(12.6 13.4) scale(0.48)">
            <path d={APPLE_PATH} fill="#ffffff" />
          </g>
          <rect x="20.5" y="39.6" width="7" height="1.8" rx="0.9" fill="#48484a" />
        </>
      );
    case "android":
      return (
        <>
          <Bg fill="#ffffff" />
          <path d="M16.5 13.5 13 8M31.5 13.5 35 8" stroke="#3ddc84" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M12 24a12 10 0 0 1 24 0z" fill="#3ddc84" />
          <circle cx="19" cy="19.5" r="1.8" fill="#ffffff" />
          <circle cx="29" cy="19.5" r="1.8" fill="#ffffff" />
          <rect x="12" y="26" width="24" height="13" rx="3" fill="#3ddc84" />
          <rect x="6.5" y="26.5" width="4" height="10" rx="2" fill="#3ddc84" />
          <rect x="37.5" y="26.5" width="4" height="10" rx="2" fill="#3ddc84" />
          <rect x="17" y="39" width="4.4" height="5" rx="2.2" fill="#3ddc84" />
          <rect x="26.6" y="39" width="4.4" height="5" rx="2.2" fill="#3ddc84" />
        </>
      );
    case "windows":
      return (
        <>
          <Bg fill="#ffffff" />
          <path d="M9 12.5 22 10.6v11.9H9z" fill="#00adef" />
          <path d="M24.4 10.3 39 8.4v14.1H24.4z" fill="#00adef" />
          <path d="M9 25h13v11.9L9 35z" fill="#00adef" />
          <path d="M24.4 25H39v14.1l-14.6-1.9z" fill="#00adef" />
        </>
      );
    case "web":
      return <AppGlyph name="chrome" uid={uid} />;
    case "linux":
      return (
        <>
          <Bg fill="#1c1c1e" />
          <ellipse cx="24" cy="26" rx="11" ry="15" fill="#111111" stroke="#48484a" strokeWidth="1" />
          <ellipse cx="24" cy="30" rx="7" ry="10" fill="#ffffff" />
          <circle cx="20.2" cy="17.5" r="2.5" fill="#ffffff" />
          <circle cx="27.8" cy="17.5" r="2.5" fill="#ffffff" />
          <circle cx="20.4" cy="17.8" r="1.2" fill="#111111" />
          <circle cx="27.6" cy="17.8" r="1.2" fill="#111111" />
          <path d="M21 21.5h6l-3 3.2z" fill="#f5a623" />
          <ellipse cx="17.5" cy="42.5" rx="4.4" ry="1.9" fill="#f5a623" />
          <ellipse cx="30.5" cy="42.5" rx="4.4" ry="1.9" fill="#f5a623" />
        </>
      );
  }
}

export function PlatformIcon({ platform, size = 48, className }: { platform: PlatformIconName; size?: number; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true"
      style={{ filter: "drop-shadow(0 2px 5px rgba(0,0,0,0.35))", flexShrink: 0 }}>
      <PlatformGlyph platform={platform} uid={uid} />
    </svg>
  );
}
