import { View } from 'react-native';
import { Button, Note } from './ui';

/** A quiet placeholder while data loads (three bars, no motion), or the error with Try again. */
export function Loading({ error, retry, label }: { error?: string | null; retry?: () => void; label: string }) {
  if (error)
    return (
      <View className="max-w-read gap-3">
        <Note kind="errsum">{error}</Note>
        {retry && <Button label="Try again" kind="secondary" onPress={retry} />}
      </View>
    );
  return (
    <View role="status" aria-busy aria-label={label} className="max-w-read gap-3 py-2">
      <View className="h-4 w-2/3 rounded-control bg-sunken" />
      <View className="h-4 w-full rounded-control bg-sunken" />
      <View className="h-4 w-1/2 rounded-control bg-sunken" />
    </View>
  );
}
