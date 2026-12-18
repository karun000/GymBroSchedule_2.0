import React from 'react';
import { createRoot } from 'react-dom/client';
import { View } from 'react-native-web';
import App from '../App';

createRoot(document.getElementById('root')).render(
  <View style={{ flex: 1, width: '100%', maxWidth: 1000, alignSelf: 'center' }}>
    <App />
  </View>,
);
