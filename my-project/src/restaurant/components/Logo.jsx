import React from 'react';


export default function Logo({ dark = false, onClick }) {
  return (
    <div className="flex flex-col items-center justify-center cursor-pointer group" onClick={onClick}>
      <span className={`text-[9px] ${dark ? 'text-[#DFDACF]/60' : 'text-[#232521]/60'} font-smooth tracking-[0.2em] mb-1 group-hover:text-[#A34A28] transition-colors`}>food & fun</span>
      <span className={`text-2xl font-bold ${dark ? 'text-white' : 'text-[#232521]'} font-smooth tracking-[0.2em] leading-none`}>MOKA</span>
      <span className="text-xl text-[#A34A28] font-handwritten -mt-1 drop-shadow-sm group-hover:scale-110 transition-transform">restaurant</span>
    </div>
  );
}