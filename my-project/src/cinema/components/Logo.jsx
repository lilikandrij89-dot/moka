import React from 'react';
import logo from '../../assets/logo.png';

export default function Logo({ onClick }) {
  return (
    <div className="flex flex-col items-center justify-center cursor-pointer group" onClick={onClick}>
      <img src={logo} alt="MOKA Cinema" className="w-24 h-auto object-contain transition-transform duration-300 group-hover:scale-105" />
    </div>
  );
}