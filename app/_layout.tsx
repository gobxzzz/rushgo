import { Slot } from 'expo-router';
import { Alert } from 'react-native';
import { useEffect } from 'react';

// ESTO ATRAPA EL ERROR Y LO MUESTRA EN PANTALLA
const defaultErrorHandler = ErrorUtils.getGlobalHandler();

ErrorUtils.setGlobalHandler((error, isFatal) => {
  if (isFatal) {
    Alert.alert(
      "¡CRASH DETECTADO!",
      `Error: ${error.message}\n\nStack: ${error.stack}`
    );
  } else {
    defaultErrorHandler(error, isFatal);
  }
});

export default function RootLayout() {
  return <Slot />;
}