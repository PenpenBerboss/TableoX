import type { Metadata, Viewport } from 'next';
import { Instrument_Sans } from 'next/font/google';
import '@fortawesome/fontawesome-free/css/all.min.css';
import './globals.css';

const instrumentSans = Instrument_Sans({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-instrument-sans',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#474AF0',
};

export const metadata: Metadata = {
  title: 'TableoX - Plateforme universelle de commande, réservation & caisse',
  description:
    'Solution tout-en-un pour restaurants, hôtels, lounges et cafés : réservations avec code, plan et tables 3D, commande privée sur tablette, paiement QR / Mobile Money, caisse temps réel, cuisine KDS, serveurs et administration complète.',
  icons: {
    icon: [
      { url: '/images/logos/tableox-icon.jpg', type: 'image/jpeg' },
    ],
    shortcut: '/images/logos/tableox-icon.jpg',
    apple: '/images/logos/tableox-icon.jpg',
  },
  openGraph: {
    title: 'TableoX - Réservation, Commande & Gestion Universelle',
    description:
      'Synchronisez en direct clients, réservations, cuisine, serveurs, caisse et administration sur une seule plateforme fluide.',
    images: [
      {
        url: '/brand/tableox-og.svg',
        width: 1200,
        height: 630,
        alt: 'TableoX - Plateforme de gestion pour restaurants et hôtels',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TableoX - Réservation, Commande & Gestion Universelle',
    description:
      'Plateforme multi-établissements : tablettes clients, cuisine KDS, caisse live et facturation QR.',
    images: ['/brand/tableox-og.svg'],
  },
};

/* Script ES5 strict : compatible avec le navigateur natif Android 4.1.2 (WebKit 534.30) */
const LEGACY_ANDROID_BOOTSTRAP = [
  '(function(){',
  'try{',
  'var ua=navigator.userAgent||"";',
  'var m=ua.match(/Android\\s+([0-9]+)\\.([0-9]+)/i);',
  'var isOldAndroid=m&&(parseInt(m[1],10)<5);',
  'var isVeryOldAndroid=m&&(parseInt(m[1],10)<4||(parseInt(m[1],10)===4&&parseInt(m[2],10)<=3));',
  'var noCssGrid=!(window.CSS&&window.CSS.supports&&window.CSS.supports("display","grid"));',
  'var noCssVars=!(window.CSS&&window.CSS.supports&&window.CSS.supports("--tx","0"));',
  'var isLegacy=Boolean(isOldAndroid||noCssGrid||noCssVars);',
  'var html=document.documentElement;',
  'if(isLegacy){',
  'html.className=(html.className?html.className+" ":"")+"legacy-android";',
  'var link=document.createElement("link");',
  'link.rel="stylesheet";',
  'link.href="/legacy-android.css";',
  'document.head.appendChild(link);',
  '}',
  'var noWebGL=!window.WebGLRenderingContext;',
  'if(!noWebGL){',
  'try{var c=document.createElement("canvas");noWebGL=!(c.getContext("webgl")||c.getContext("experimental-webgl"));}catch(e){noWebGL=true;}',
  '}',
  'if(noWebGL||isOldAndroid){',
  'html.className=(html.className?html.className+" ":"")+"no-webgl";',
  '}',
  'if(!window.console){window.console={log:function(){},warn:function(){},error:function(){},info:function(){}};}',
  'if(!window.requestAnimationFrame){window.requestAnimationFrame=function(cb){return window.setTimeout(function(){cb(+new Date());},16);};}',
  'if(!window.cancelAnimationFrame){window.cancelAnimationFrame=function(id){window.clearTimeout(id);};}',
  'if(!NodeList.prototype.forEach){NodeList.prototype.forEach=Array.prototype.forEach;}',
  'if(!Element.prototype.matches){Element.prototype.matches=Element.prototype.webkitMatchesSelector||Element.prototype.msMatchesSelector;}',
  'if(!Element.prototype.closest){Element.prototype.closest=function(s){var el=this;while(el&&el.nodeType===1){if(el.matches(s))return el;el=el.parentElement||el.parentNode;}return null;};}',
  'if(!Array.prototype.includes){Array.prototype.includes=function(v,from){var i=from||0;for(;i<this.length;i++){if(this[i]===v)return true;}return false;};}',
  'if(!Object.assign){Object.assign=function(t){if(t==null)return t;var to=Object(t);for(var i=1;i<arguments.length;i++){var src=arguments[i];if(src!=null){for(var k in src){if(Object.prototype.hasOwnProperty.call(src,k)){to[k]=src[k];}}}}return to;};}',
  'var needsLite=isVeryOldAndroid||typeof Promise==="undefined"||typeof Symbol==="undefined"||typeof Map==="undefined"||typeof Object.values!=="function";',
  'if(needsLite&&window.location&&window.location.pathname!=="/legacy.html"){',
  'window.setTimeout(function(){',
  'if(document.body&&!document.getElementById("tx-legacy-banner")){',
  'var b=document.createElement("div");',
  'b.id="tx-legacy-banner";',
  'b.style.cssText="background:#14162B;color:#FFFFFF;padding:10px 14px;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.4;text-align:center;border-bottom:3px solid #474AF0;";',
  'b.innerHTML="Version Android ancienne d\\u00e9tect\\u00e9e : <a href=\\"/legacy.html\\" style=\\"color:#FFFFFF;background:#474AF0;padding:6px 12px;margin-left:8px;text-decoration:none;border-radius:6px;font-weight:bold;display:inline-block;\\">Ouvrir TableoX Lite (Android 4.1.2)</a>";',
  'document.body.insertBefore(b,document.body.firstChild);',
  '}',
  '},1500);',
  'if(isVeryOldAndroid&&window.location.search.indexOf("full=1")===-1){',
  'window.location.replace("/legacy.html");',
  '}',
  '}',
  '}catch(e){}',
  '})();',
].join('');

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={instrumentSans.variable} suppressHydrationWarning>
      <head>
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="format-detection" content="telephone=no" />
        <script dangerouslySetInnerHTML={{ __html: LEGACY_ANDROID_BOOTSTRAP }} />
      </head>
      <body
        className="font-sans bg-white text-[#14162B] antialiased selection:bg-[#474AF0]/20 selection:text-[#2B2EC0]"
        suppressHydrationWarning
      >
        <noscript>
          <div className="bg-[#14162B] text-white px-4 py-3 text-center text-sm font-semibold">
            JavaScript avancé désactivé ou appareil ancien.{' '}
            <a href="/legacy.html" className="underline text-[#A3A6FF]">
              Ouvrir la version légère compatible Android 4.1.2
            </a>
          </div>
        </noscript>
        {children}
      </body>
    </html>
  );
}
