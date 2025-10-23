import React from 'react';

const EmptyDeckIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 64 64" {...props}>
        <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 20h36v28a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4V20z"></path>
        <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M50 20L32 9.33 14 20"></path>
        <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M24.46 34.46a10 10 0 1 0 14.14 14.14 10 10 0 0 0-14.14-14.14z"></path>
        <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M42.07 31.93L27.93 46.07"></path>
    </svg>
);

export default EmptyDeckIcon;
