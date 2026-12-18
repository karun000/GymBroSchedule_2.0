import React from 'react';
import { Text } from 'react-native-web';
import glyphs from 'react-native-vector-icons/glyphmaps/MaterialCommunityIcons.json';
import font from 'react-native-vector-icons/Fonts/MaterialCommunityIcons.ttf?url';

document.fonts.add(new FontFace('GymBroMaterial', `url(${font})`));

export default function Icon({ name, size = 24, color, style, ...props }) {
  return <Text {...props} style={[{ fontFamily: 'GymBroMaterial', fontSize: size, color }, style]}>{String.fromCodePoint(glyphs[name] ?? 63)}</Text>;
}
