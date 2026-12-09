import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, radius, spacing } from '../../theme/theme';
import { Text, type TextColor } from './Text';

type Variant = 'primary' | 'secondary' | 'ghost';
type Size = 'lg' | 'md';

export interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  label: string;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

const labelColor: Record<Variant, TextColor> = {
  primary: 'text',
  secondary: 'text',
  ghost: 'primary',
};

export function Button({
  label,
  variant = 'primary',
  size = 'lg',
  loading = false,
  fullWidth = true,
  leftIcon,
  disabled,
  onPress,
  style,
  ...rest
}: ButtonProps) {
  const isDisabled = !!disabled || loading;

  return (
    <Pressable
      {...rest}
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={rest.accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        sizeStyles[size],
        variantStyles[variant].container,
        pressed && !isDisabled ? variantStyles[variant].pressed : null,
        isDisabled ? styles.disabled : null,
        fullWidth ? styles.fullWidth : styles.auto,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.text} />
      ) : (
        <View style={styles.content}>
          {leftIcon ? <View style={styles.icon}>{leftIcon}</View> : null}
          <Text variant="button" color={labelColor[variant]} numberOfLines={2} align="center">
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  icon: { marginRight: spacing.sm },
  disabled: { opacity: 0.5 },
  fullWidth: { alignSelf: 'stretch' },
  auto: { alignSelf: 'flex-start' },
});

const sizeStyles = StyleSheet.create({
  lg: { minHeight: 56, paddingHorizontal: spacing.xl, paddingVertical: spacing.md },
  md: { minHeight: 48, paddingHorizontal: spacing.xl - 4, paddingVertical: spacing.sm },
});

const variantStyles = {
  primary: StyleSheet.create({
    container: { backgroundColor: colors.primary },
    pressed: { backgroundColor: colors.primaryPressed },
  }),
  secondary: StyleSheet.create({
    container: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: colors.text },
    pressed: { backgroundColor: 'rgba(255,255,255,0.08)' },
  }),
  ghost: StyleSheet.create({
    container: { backgroundColor: 'transparent' },
    pressed: { backgroundColor: 'rgba(30,144,255,0.12)' },
  }),
};