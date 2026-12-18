import React from 'react';
import { Text } from 'react-native-web';
import glyphs from 'react-native-vector-icons/glyphmaps/Ionicons.json';
import font from 'react-native-vector-icons/Fonts/Ionicons.ttf?url';

document.fonts.add(new FontFace('GymBroIonicons', `url(${font})`));

export default function Icon({ name, size = 24, color, style, ...props }) {
  return <Text {...props} style={[{ fontFamily: 'GymBroIonicons', fontSize: size, color }, style]}>{String.fromCodePoint(glyphs[name] ?? 63)}</Text>;
}
