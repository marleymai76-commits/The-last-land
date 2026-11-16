import React from 'react';
import {
  Bolt,
  Cog,
  Coins,
  Droplets,
  FileCode2,
  Hammer,
  Layers,
  Shirt,
  Sprout,
  Sun,
  Wheat,
  Wrench,
} from 'lucide-react';
import type { ItemId } from '../types/game';

interface ItemIconProps {
  itemId: ItemId;
  className?: string;
}

export const ItemIcon: React.FC<ItemIconProps> = ({ itemId, className = 'w-4 h-4' }) => {
  switch (itemId) {
    case 'caps':
      return <Coins className={`${className} text-amber-600`} />;
    case 'scrap':
      return <Wrench className={`${className} text-[#5D534B]`} />;
    case 'water':
      return <Droplets className={`${className} text-sky-600`} />;
    case 'wheat':
      return <Wheat className={`${className} text-amber-500`} />;
    case 'corn':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <ellipse cx="12" cy="11.5" rx="4.2" ry="7" fill="#FACC15" stroke="#92400E" strokeWidth="1.7" />
          <path
            d="M8 14C8 17.5 10 19.5 12 20.5C9.5 19.5 6.8 16.5 7 12.5"
            fill="#4ADE80"
            stroke="#15803D"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M16 14C16 17.5 14 19.5 12 20.5C14.5 19.5 17.2 16.5 17 12.5"
            fill="#22C55E"
            stroke="#15803D"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M10.5 8H13.5M10 11H14M10.5 14H13.5" stroke="#B45309" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'tomato':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="13.5" r="7" fill="#EF4444" stroke="#991B1B" strokeWidth="1.8" />
          <path d="M12 6.5C12 5 13.5 3.5 15 3" stroke="#16A34A" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M9 7.5L12 6.5L15 7.5" stroke="#16A34A" strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="9.8" cy="11.5" r="1.4" fill="#FECACA" />
        </svg>
      );
    case 'cactus':
      return <Sprout className={`${className} text-emerald-600`} />;
    case 'bread':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path
            d="M4 14.5C4 10.5 7.2 7.5 12 7.5C16.8 7.5 20 10.5 20 14.5C20 16.7 18.4 18 16 18H8C5.6 18 4 16.7 4 14.5Z"
            fill="#EAA45B"
            stroke="#78350F"
            strokeWidth="1.8"
          />
          <path d="M8.5 10.5L10.5 13M12 9.8L13.8 12.5M15.5 10.8L16.5 12.8" stroke="#92400E" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'cloth':
      return <Shirt className={`${className} text-indigo-600`} />;
    case 'mechParts':
      return <Cog className={`${className} text-orange-600`} />;
    case 'bolts':
      return <Bolt className={`${className} text-amber-700`} />;
    case 'metalPlates':
      return <Layers className={`${className} text-slate-600`} />;
    case 'blueprint':
      return <FileCode2 className={`${className} text-cyan-700`} />;
    case 'solarCell':
      return <Sun className={`${className} text-sky-600`} />;
    default:
      return <Hammer className={`${className} text-[#8C5220]`} />;
  }
};
