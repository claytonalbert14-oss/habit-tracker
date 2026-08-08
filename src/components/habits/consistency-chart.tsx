import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ConsistencyChartProps = {
  data: { date: string; completed: boolean }[];
};

const CELL_SIZE = 14;

export function ConsistencyChart({ data }: ConsistencyChartProps) {
  const theme = useTheme();

  return (
    <View style={styles.grid}>
      {data.map((entry) => (
        <View
          key={entry.date}
          style={[styles.cell, { backgroundColor: entry.completed ? '#2fb380' : theme.backgroundSelected }]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one,
  },
  cell: {
    width: CELL_SIZE,
    height: CELL_SIZE,
    borderRadius: 4,
  },
});
