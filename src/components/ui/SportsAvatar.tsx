import React from 'react';
import Svg, { Circle, Rect, Path, G, Ellipse } from 'react-native-svg';

export interface AvatarConfig {
  skin: string;
  hairColor: string;
  hairStyle: 'short' | 'long' | 'bun' | 'afro' | 'bald';
  outfit: 'running' | 'cycling' | 'hoodie';
  outfitColor: string;
  accessory: 'none' | 'helmet' | 'cap' | 'glasses';
}

export const SportsAvatar = ({ config, size = 120 }: { config: AvatarConfig, size?: number }) => {
  const { skin, hairColor, hairStyle, outfit, outfitColor, accessory } = config;

  // Colores secundarios para sombras
  const skinDark = 'rgba(0,0,0,0.1)';
  
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      {/* --- PIERNAS --- */}
      <Rect x="75" y="140" width="18" height="40" fill={skin} rx="8" />
      <Rect x="107" y="140" width="18" height="40" fill={skin} rx="8" />
      
      {/* Zapatos */}
      <Rect x="65" y="170" width="30" height="12" fill="#FFFFFF" rx="6" />
      <Rect x="105" y="170" width="30" height="12" fill="#FFFFFF" rx="6" />
      <Path d="M 65 175 L 95 175 M 105 175 L 135 175" stroke="#CCC" strokeWidth="2" />

      {/* --- BRAZOS --- */}
      <Rect x="45" y="85" width="16" height="45" fill={skin} rx="8" />
      <Rect x="139" y="85" width="16" height="45" fill={skin} rx="8" />
      {/* Manos */}
      <Circle cx="53" cy="135" r="9" fill={skin} />
      <Circle cx="147" cy="135" r="9" fill={skin} />

      {/* --- TORSO / ROPA --- */}
      <G>
        {/* Forma base de la ropa */}
        <Path d="M 60 85 Q 100 100 140 85 L 145 140 Q 100 150 55 140 Z" fill={outfitColor} />
        
        {/* Detalles según la ropa */}
        {outfit === 'running' && (
          <G>
            {/* Franja diagonal estilo running */}
            <Path d="M 60 85 Q 100 100 140 85 L 135 100 Q 100 115 65 100 Z" fill="#FFFFFF" opacity={0.3} />
            <Path d="M 75 120 L 90 120" stroke="#FFFFFF" strokeWidth="3" opacity={0.5} />
            <Path d="M 110 120 L 125 120" stroke="#FFFFFF" strokeWidth="3" opacity={0.5} />
          </G>
        )}
        
        {outfit === 'cycling' && (
          <G>
            {/* Franjas de ciclismo y cremallera */}
            <Rect x="70" y="110" width="60" height="6" fill="#FFFFFF" opacity={0.6} />
            <Rect x="70" y="125" width="60" height="6" fill="#FFFFFF" opacity={0.6} />
            <Path d="M 100 85 L 100 140" stroke="#000" strokeWidth="2" opacity={0.3} />
          </G>
        )}

        {outfit === 'hoodie' && (
          <G>
            {/* Cordones y bolsillo de la sudadera */}
            <Path d="M 85 85 L 85 100 M 115 85 L 115 100" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
            <Path d="M 70 120 L 130 120 Q 120 140 100 140 Q 80 140 70 120" fill="rgba(0,0,0,0.1)" />
          </G>
        )}
      </G>

      {/* --- CUELLO Y CABEZA --- */}
      <Rect x="90" y="70" width="20" height="15" fill={skin} />
      
      {/* Orejas */}
      <Circle cx="65" cy="55" r="8" fill={skin} />
      <Circle cx="135" cy="55" r="8" fill={skin} />

      {/* Cara */}
      <Rect x="65" y="25" width="70" height="65" fill={skin} rx="25" />
      <Path d="M 65 70 Q 100 90 135 70" fill={skin} />
      
      {/* --- RASGOS FACIALES --- */}
      <G>
        {/* Cejas */}
        <Path d="M 80 45 Q 85 42 90 45" stroke={hairColor} strokeWidth="3" fill="none" strokeLinecap="round" />
        <Path d="M 110 45 Q 115 42 120 45" stroke={hairColor} strokeWidth="3" fill="none" strokeLinecap="round" />
        
        {/* Ojos */}
        <Ellipse cx="85" cy="55" rx="5" ry="7" fill="#FFFFFF" />
        <Ellipse cx="115" cy="55" rx="5" ry="7" fill="#FFFFFF" />
        <Circle cx="85" cy="55" r="3" fill="#2C1B18" />
        <Circle cx="115" cy="55" r="3" fill="#2C1B18" />
        {/* Brillo en los ojos */}
        <Circle cx="86" cy="53" r="1.5" fill="#FFFFFF" />
        <Circle cx="116" cy="53" r="1.5" fill="#FFFFFF" />

        {/* Nariz */}
        <Path d="M 100 55 L 100 62" stroke={skinDark} strokeWidth="2" strokeLinecap="round" />

        {/* Boca (Sonrisa) */}
        <Path d="M 90 70 Q 100 78 110 70" stroke="#2C1B18" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      </G>

      {/* --- PELO --- */}
      <G>
        {hairStyle === 'short' && (
          <Path d="M 65 40 Q 100 10 135 40 L 135 25 Q 100 0 65 25 Z" fill={hairColor} />
        )}
        {hairStyle === 'long' && (
          <G>
            <Path d="M 65 40 Q 100 10 135 40 L 135 25 Q 100 0 65 25 Z" fill={hairColor} />
            <Path d="M 60 40 L 55 80 L 70 80 L 70 40 Z" fill={hairColor} />
            <Path d="M 140 40 L 145 80 L 130 80 L 130 40 Z" fill={hairColor} />
          </G>
        )}
        {hairStyle === 'bun' && (
          <G>
            <Path d="M 65 40 Q 100 10 135 40 L 135 25 Q 100 0 65 25 Z" fill={hairColor} />
            <Circle cx="100" cy="10" r="12" fill={hairColor} />
          </G>
        )}
        {hairStyle === 'afro' && (
          <G>
            <Circle cx="100" cy="25" r="40" fill={hairColor} />
            <Rect x="65" y="25" width="70" height="30" fill={skin} rx="10" />
          </G>
        )}
      </G>

      {/* --- ACCESORIOS --- */}
      {accessory === 'glasses' && (
        <G>
          <Rect x="75" y="48" width="20" height="14" rx="4" fill="none" stroke="#333" strokeWidth="3" />
          <Rect x="105" y="48" width="20" height="14" rx="4" fill="none" stroke="#333" strokeWidth="3" />
          <Path d="M 95 55 L 105 55" stroke="#333" strokeWidth="3" />
        </G>
      )}
      {accessory === 'helmet' && (
        <Path d="M 60 30 Q 100 -10 140 30 Q 100 20 60 30" fill="#F0F0F0" stroke="#CCC" strokeWidth="2" />
      )}
      {accessory === 'cap' && (
        <G>
          <Path d="M 60 30 Q 100 -5 140 30 Q 100 20 60 30" fill="#FF3B30" />
          <Path d="M 135 30 L 155 30 Q 155 35 135 35 Z" fill="#FF3B30" />
        </G>
      )}

    </Svg>
  );
};