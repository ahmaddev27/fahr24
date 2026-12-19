import { StyleSheet, View } from 'react-native';
import { colors } from '../theme/tokens';

/** Two overlapping sheets. Decorative: the pressable that holds it carries the label. */
export function CopyIcon() {
  return (
    <View style={styles.box} accessibilityElementsHidden importantForAccessibility="no">
      <View style={[styles.sheet, styles.back]} />
      <View style={[styles.sheet, styles.front]} />
    </View>
  );
}

const SHEET = 12;
const styles = StyleSheet.create({
  box: { width: 20, height: 20 },
  sheet: {
    position: 'absolute',
    width: SHEET,
    height: SHEET + 2,
    borderWidth: 2,
    borderColor: colors.text,
    borderRadius: 3,
  },
  back: { top: 0, left: 0 },
  front: { bottom: 0, right: 0, backgroundColor: colors.background },
});
