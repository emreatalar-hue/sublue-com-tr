// Test düzeneği: next/script yerine (Next.js afterInteractive betikleri hidrasyondan sonra yükler; burada defer ile eşdeğer)
export default function Script({ src, strategy, ...rest }) { return <script src={src} defer {...rest} />; }
