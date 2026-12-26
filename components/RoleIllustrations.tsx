'use client';

import type { AppView } from '@/store/useStore';

export default function RoleIllustration({ role }: { role: AppView }) {
  if (role === 'client') {
    return (
      <div className="w-full h-full bg-[#F1F3FF] flex items-center justify-center p-4 overflow-hidden">
        <svg viewBox="0 0 280 160" className="w-full h-full max-w-[260px]" fill="none" aria-hidden="true">
          {/* Subtle grid */}
          <rect x="8" y="8" width="264" height="144" rx="14" fill="#F6F7FC" stroke="#CFD2FB" strokeWidth="1.2" />
          {/* Tablet body */}
          <rect x="44" y="22" width="144" height="116" rx="12" fill="#14162B" />
          <rect x="52" y="30" width="128" height="100" rx="7" fill="#FFFFFF" />
          {/* App top bar */}
          <rect x="52" y="30" width="128" height="18" rx="7" fill="#EEF0FF" />
          <rect x="60" y="37" width="38" height="4" rx="2" fill="#474AF0" />
          <circle cx="168" cy="39" r="3.5" fill="#0F9B8E" />
          {/* Menu cards */}
          <rect x="60" y="56" width="52" height="30" rx="5" fill="#F6F7FC" stroke="#E2E5F0" strokeWidth="1" />
          <circle cx="74" cy="71" r="8" fill="#474AF0" fillOpacity="0.18" />
          <circle cx="74" cy="71" r="4.5" fill="#474AF0" />
          <rect x="86" y="65" width="20" height="3.5" rx="1.75" fill="#14162B" />
          <rect x="86" y="72" width="14" height="3" rx="1.5" fill="#7F85A3" />

          <rect x="119" y="56" width="52" height="30" rx="5" fill="#F6F7FC" stroke="#E2E5F0" strokeWidth="1" />
          <circle cx="133" cy="71" r="8" fill="#0F9B8E" fillOpacity="0.16" />
          <circle cx="133" cy="71" r="4.5" fill="#0F9B8E" />
          <rect x="145" y="65" width="20" height="3.5" rx="1.75" fill="#14162B" />
          <rect x="145" y="72" width="14" height="3" rx="1.5" fill="#7F85A3" />

          {/* Order CTA bar */}
          <rect x="60" y="96" width="111" height="24" rx="6" fill="#474AF0" />
          <rect x="72" y="106" width="46" height="4" rx="2" fill="#FFFFFF" />
          <rect x="140" y="104" width="22" height="8" rx="4" fill="#FFFFFF" fillOpacity="0.28" />

          {/* Floating 3D Table module */}
          <g>
            <rect x="176" y="42" width="76" height="76" rx="12" fill="#FFFFFF" stroke="#A8ACFA" strokeWidth="1.4" />
            <ellipse cx="214" cy="94" rx="22" ry="6" fill="#14162B" fillOpacity="0.08" />
            <rect x="196" y="68" width="36" height="14" rx="4" fill="#474AF0" />
            <rect x="200" y="82" width="4" height="10" rx="1.5" fill="#14162B" />
            <rect x="224" y="82" width="4" height="10" rx="1.5" fill="#14162B" />
            <rect x="188" y="64" width="7" height="14" rx="3" fill="#0F9B8E" />
            <rect x="233" y="64" width="7" height="14" rx="3" fill="#0F9B8E" />
            <rect x="207" y="54" width="14" height="8" rx="2.5" fill="#E6F6F4" stroke="#0F9B8E" strokeWidth="1" />
          </g>
        </svg>
      </div>
    );
  }

  if (role === 'server') {
    return (
      <div className="w-full h-full bg-[#E6F6F4] flex items-center justify-center p-4 overflow-hidden">
        <svg viewBox="0 0 280 160" className="w-full h-full max-w-[260px]" fill="none" aria-hidden="true">
          <rect x="8" y="8" width="264" height="144" rx="14" fill="#F3FAF9" stroke="#B2E0DA" strokeWidth="1.2" />
          {/* Floor zone map on left */}
          <rect x="26" y="28" width="124" height="104" rx="10" fill="#FFFFFF" stroke="#B2E0DA" strokeWidth="1.2" />
          <rect x="38" y="42" width="36" height="28" rx="6" fill="#E6F6F4" stroke="#0F9B8E" strokeWidth="1.4" />
          <rect x="49" y="53" width="14" height="6" rx="2" fill="#0F9B8E" />
          <rect x="96" y="42" width="36" height="28" rx="6" fill="#EEF0FF" stroke="#474AF0" strokeWidth="1.4" />
          <rect x="107" y="53" width="14" height="6" rx="2" fill="#474AF0" />
          <rect x="38" y="88" width="36" height="28" rx="6" fill="#F6F7FC" stroke="#E2E5F0" strokeWidth="1.2" />
          <rect x="96" y="88" width="36" height="28" rx="6" fill="#0F9B8E" />
          <rect x="106" y="99" width="16" height="6" rx="2" fill="#FFFFFF" />
          {/* Dispatch connection lines */}
          <path d="M74 56H96" stroke="#474AF0" strokeWidth="1.5" strokeDasharray="3 3" />
          <path d="M114 70V88" stroke="#0F9B8E" strokeWidth="1.5" strokeDasharray="3 3" />
          {/* Handheld TPE terminal */}
          <rect x="172" y="20" width="76" height="120" rx="12" fill="#14162B" />
          <rect x="180" y="30" width="60" height="58" rx="6" fill="#FFFFFF" />
          <rect x="186" y="38" width="48" height="12" rx="3" fill="#0F9B8E" />
          <rect x="192" y="42" width="26" height="4" rx="2" fill="#FFFFFF" />
          <rect x="186" y="56" width="34" height="4" rx="2" fill="#14162B" />
          <rect x="186" y="64" width="24" height="3.5" rx="1.75" fill="#7F85A3" />
          <rect x="186" y="73" width="48" height="9" rx="3" fill="#474AF0" />
          {/* Receipt slip slot */}
          <rect x="188" y="96" width="44" height="5" rx="2.5" fill="#3C2D22" />
          <rect x="192" y="106" width="10" height="8" rx="2" fill="#3C2D22" />
          <rect x="205" y="106" width="10" height="8" rx="2" fill="#3C2D22" />
          <rect x="218" y="106" width="10" height="8" rx="2" fill="#3C2D22" />
          <rect x="192" y="118" width="36" height="8" rx="2" fill="#474AF0" />
        </svg>
      </div>
    );
  }

  if (role === 'kitchen') {
    return (
      <div className="w-full h-full bg-[#14162B] flex items-center justify-center p-4 overflow-hidden">
        <svg viewBox="0 0 280 160" className="w-full h-full max-w-[260px]" fill="none" aria-hidden="true">
          {/* Expo metallic rail */}
          <rect x="20" y="24" width="240" height="9" rx="4.5" fill="#4E5470" />
          <rect x="20" y="24" width="240" height="3" rx="1.5" fill="#787E9C" />
          {/* Ticket 1: Pending */}
          <g>
            <rect x="30" y="33" width="66" height="96" rx="6" fill="#FFFFFF" />
            <rect x="30" y="33" width="66" height="20" rx="6" fill="#F59E0B" />
            <rect x="30" y="45" width="66" height="8" fill="#F59E0B" />
            <rect x="40" y="41" width="24" height="6" rx="2" fill="#14162B" />
            <rect x="40" y="64" width="46" height="5" rx="2.5" fill="#14162B" />
            <rect x="40" y="75" width="36" height="4" rx="2" fill="#7F85A3" />
            <rect x="40" y="85" width="42" height="4" rx="2" fill="#7F85A3" />
            <rect x="40" y="106" width="46" height="14" rx="4" fill="#FEF6E4" />
            <rect x="48" y="111" width="30" height="4" rx="2" fill="#9A6700" />
          </g>
          {/* Ticket 2: Preparing */}
          <g>
            <rect x="107" y="33" width="66" height="106" rx="6" fill="#FFFFFF" />
            <rect x="107" y="33" width="66" height="20" rx="6" fill="#474AF0" />
            <rect x="107" y="45" width="66" height="8" fill="#474AF0" />
            <rect x="117" y="41" width="28" height="6" rx="2" fill="#FFFFFF" />
            <rect x="117" y="64" width="46" height="5" rx="2.5" fill="#14162B" />
            <rect x="117" y="75" width="40" height="4" rx="2" fill="#5A607F" />
            <rect x="117" y="85" width="34" height="4" rx="2" fill="#7F85A3" />
            <rect x="117" y="95" width="44" height="4" rx="2" fill="#7F85A3" />
            <rect x="117" y="114" width="46" height="16" rx="4" fill="#474AF0" />
            <rect x="127" y="120" width="26" height="4" rx="2" fill="#FFFFFF" />
          </g>
          {/* Ticket 3: Ready */}
          <g>
            <rect x="184" y="33" width="66" height="92" rx="6" fill="#FFFFFF" />
            <rect x="184" y="33" width="66" height="20" rx="6" fill="#0F9B8E" />
            <rect x="184" y="45" width="66" height="8" fill="#0F9B8E" />
            <rect x="194" y="41" width="24" height="6" rx="2" fill="#FFFFFF" />
            <rect x="194" y="64" width="44" height="5" rx="2.5" fill="#14162B" />
            <rect x="194" y="75" width="38" height="4" rx="2" fill="#7F85A3" />
            <rect x="194" y="85" width="32" height="4" rx="2" fill="#7F85A3" />
            <rect x="194" y="102" width="46" height="14" rx="4" fill="#E6F6F4" />
            <rect x="203" y="107" width="28" height="4" rx="2" fill="#0F9B8E" />
          </g>
          {/* Steel clips */}
          <rect x="57" y="21" width="12" height="14" rx="3" fill="#B2B5F8" />
          <rect x="134" y="21" width="12" height="14" rx="3" fill="#B2B5F8" />
          <rect x="211" y="21" width="12" height="14" rx="3" fill="#5EDAD0" />
        </svg>
      </div>
    );
  }

  if (role === 'cashier') {
    return (
      <div className="w-full h-full bg-[#E8EAFF] flex items-center justify-center p-4 overflow-hidden">
        <svg viewBox="0 0 280 160" className="w-full h-full max-w-[260px]" fill="none" aria-hidden="true">
          <rect x="8" y="8" width="264" height="144" rx="14" fill="#F7F8FF" stroke="#CFD2FB" strokeWidth="1.2" />
          {/* Register screen */}
          <rect x="30" y="24" width="136" height="86" rx="10" fill="#14162B" />
          <rect x="38" y="32" width="120" height="70" rx="6" fill="#FFFFFF" />
          <rect x="46" y="40" width="54" height="6" rx="3" fill="#14162B" />
          <rect x="114" y="40" width="36" height="6" rx="3" fill="#474AF0" />
          <line x1="46" y1="54" x2="150" y2="54" stroke="#E2E5F0" strokeWidth="1" />
          <rect x="46" y="61" width="60" height="4" rx="2" fill="#7F85A3" />
          <rect x="122" y="61" width="28" height="4" rx="2" fill="#14162B" />
          <rect x="46" y="71" width="48" height="4" rx="2" fill="#7F85A3" />
          <rect x="122" y="71" width="28" height="4" rx="2" fill="#14162B" />
          <rect x="46" y="83" width="104" height="12" rx="4" fill="#0F9B8E" />
          {/* Base drawer */}
          <rect x="24" y="114" width="148" height="22" rx="6" fill="#14162B" />
          <rect x="82" y="122" width="32" height="5" rx="2.5" fill="#B2B5F8" />
          {/* Receipt + QR card */}
          <rect x="184" y="26" width="68" height="110" rx="8" fill="#FFFFFF" stroke="#A8ACFA" strokeWidth="1.3" />
          <rect x="196" y="38" width="44" height="6" rx="3" fill="#474AF0" />
          {/* Stylized QR matrix */}
          <rect x="198" y="54" width="16" height="16" rx="2" stroke="#14162B" strokeWidth="2" />
          <rect x="203" y="59" width="6" height="6" fill="#14162B" />
          <rect x="222" y="54" width="16" height="16" rx="2" stroke="#14162B" strokeWidth="2" />
          <rect x="227" y="59" width="6" height="6" fill="#14162B" />
          <rect x="198" y="78" width="16" height="16" rx="2" stroke="#14162B" strokeWidth="2" />
          <rect x="203" y="83" width="6" height="6" fill="#14162B" />
          <rect x="222" y="78" width="7" height="7" fill="#474AF0" />
          <rect x="232" y="88" width="6" height="6" fill="#0F9B8E" />
          <rect x="222" y="89" width="6" height="5" fill="#14162B" />
          <rect x="196" y="106" width="44" height="4" rx="2" fill="#7F85A3" />
          <rect x="196" y="116" width="44" height="9" rx="3" fill="#E6F6F4" />
          <rect x="204" y="119" width="28" height="3" rx="1.5" fill="#0F9B8E" />
        </svg>
      </div>
    );
  }

  if (role === 'admin') {
    return (
      <div className="w-full h-full bg-[#EEF0FF] flex items-center justify-center p-4 overflow-hidden">
        <svg viewBox="0 0 280 160" className="w-full h-full max-w-[260px]" fill="none" aria-hidden="true">
          <rect x="20" y="18" width="240" height="124" rx="12" fill="#FFFFFF" stroke="#CFD2FB" strokeWidth="1.4" />
          {/* Sidebar */}
          <rect x="20" y="18" width="52" height="124" rx="12" fill="#14162B" />
          <rect x="60" y="18" width="12" height="124" fill="#14162B" />
          <rect x="31" y="32" width="30" height="8" rx="4" fill="#474AF0" />
          <rect x="31" y="50" width="28" height="4.5" rx="2.25" fill="#FFFFFF" fillOpacity="0.65" />
          <rect x="31" y="64" width="24" height="4.5" rx="2.25" fill="#FFFFFF" fillOpacity="0.35" />
          <rect x="31" y="78" width="30" height="4.5" rx="2.25" fill="#FFFFFF" fillOpacity="0.35" />
          <rect x="31" y="92" width="22" height="4.5" rx="2.25" fill="#FFFFFF" fillOpacity="0.35" />
          {/* KPI Row */}
          <rect x="86" y="30" width="50" height="28" rx="6" fill="#EEF0FF" />
          <rect x="93" y="38" width="22" height="4" rx="2" fill="#474AF0" />
          <rect x="93" y="46" width="32" height="6" rx="2" fill="#14162B" />
          <rect x="144" y="30" width="50" height="28" rx="6" fill="#E6F6F4" />
          <rect x="151" y="38" width="24" height="4" rx="2" fill="#0F9B8E" />
          <rect x="151" y="46" width="28" height="6" rx="2" fill="#14162B" />
          <rect x="202" y="30" width="46" height="28" rx="6" fill="#F6F7FC" stroke="#E2E5F0" strokeWidth="1" />
          <rect x="209" y="38" width="18" height="4" rx="2" fill="#7F85A3" />
          <rect x="209" y="46" width="26" height="6" rx="2" fill="#14162B" />
          {/* Bar Chart */}
          <rect x="86" y="68" width="108" height="62" rx="8" fill="#F6F7FC" stroke="#E2E5F0" strokeWidth="1" />
          <rect x="98" y="102" width="11" height="20" rx="3" fill="#A8ACFA" />
          <rect x="115" y="92" width="11" height="30" rx="3" fill="#474AF0" />
          <rect x="132" y="98" width="11" height="24" rx="3" fill="#0F9B8E" />
          <rect x="149" y="80" width="11" height="42" rx="3" fill="#474AF0" />
          <rect x="166" y="88" width="11" height="34" rx="3" fill="#0F9B8E" />
          {/* Settings sliders */}
          <rect x="202" y="68" width="46" height="62" rx="8" fill="#F6F7FC" stroke="#E2E5F0" strokeWidth="1" />
          <line x1="210" y1="84" x2="240" y2="84" stroke="#A8ACFA" strokeWidth="3" strokeLinecap="round" />
          <circle cx="228" cy="84" r="4.5" fill="#474AF0" />
          <line x1="210" y1="100" x2="240" y2="100" stroke="#B2E0DA" strokeWidth="3" strokeLinecap="round" />
          <circle cx="218" cy="100" r="4.5" fill="#0F9B8E" />
          <line x1="210" y1="116" x2="240" y2="116" stroke="#A8ACFA" strokeWidth="3" strokeLinecap="round" />
          <circle cx="234" cy="116" r="4.5" fill="#14162B" />
        </svg>
      </div>
    );
  }

  // superadmin
  return (
    <div className="w-full h-full bg-[#0F1124] flex items-center justify-center p-4 overflow-hidden">
      <svg viewBox="0 0 280 160" className="w-full h-full max-w-[260px]" fill="none" aria-hidden="true">
        {/* Connection arcs */}
        <path d="M140 80L64 42" stroke="#B2B5F8" strokeOpacity="0.55" strokeWidth="1.6" strokeDasharray="4 4" />
        <path d="M140 80L216 42" stroke="#5EDAD0" strokeOpacity="0.55" strokeWidth="1.6" strokeDasharray="4 4" />
        <path d="M140 80L64 118" stroke="#5EDAD0" strokeOpacity="0.55" strokeWidth="1.6" strokeDasharray="4 4" />
        <path d="M140 80L216 118" stroke="#B2B5F8" strokeOpacity="0.55" strokeWidth="1.6" strokeDasharray="4 4" />
        {/* Orbiting tenant cards */}
        <rect x="28" y="24" width="68" height="36" rx="8" fill="#1F223D" stroke="#B2B5F8" strokeWidth="1.2" />
        <rect x="38" y="34" width="24" height="5" rx="2.5" fill="#474AF0" />
        <rect x="38" y="44" width="44" height="4" rx="2" fill="#FFFFFF" fillOpacity="0.65" />

        <rect x="184" y="24" width="68" height="36" rx="8" fill="#075750" stroke="#5EDAD0" strokeWidth="1.2" />
        <rect x="194" y="34" width="24" height="5" rx="2.5" fill="#5EDAD0" />
        <rect x="194" y="44" width="42" height="4" rx="2" fill="#FFFFFF" fillOpacity="0.65" />

        <rect x="28" y="100" width="68" height="36" rx="8" fill="#075750" stroke="#5EDAD0" strokeWidth="1.2" />
        <rect x="38" y="110" width="20" height="5" rx="2.5" fill="#5EDAD0" />
        <rect x="38" y="120" width="44" height="4" rx="2" fill="#FFFFFF" fillOpacity="0.65" />

        <rect x="184" y="100" width="68" height="36" rx="8" fill="#1F223D" stroke="#B2B5F8" strokeWidth="1.2" />
        <rect x="194" y="110" width="26" height="5" rx="2.5" fill="#474AF0" />
        <rect x="194" y="120" width="40" height="4" rx="2" fill="#FFFFFF" fillOpacity="0.65" />

        {/* Central Super Admin core */}
        <circle cx="140" cy="80" r="30" fill="#474AF0" fillOpacity="0.22" />
        <circle cx="140" cy="80" r="22" fill="#474AF0" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="1.5" />
        <path d="M129 86L132 74L140 80L148 74L151 86H129Z" fill="#FFFFFF" />
      </svg>
    </div>
  );
}
