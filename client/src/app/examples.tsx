import { View } from 'react-native';
import { ExamplesList } from '../components/Examples';
import { PublicPage } from '../components/Public';
import { T } from '../components/ui';

/** /examples (public): recorded calls with their transcripts. */
export default function ExamplesScreen() {
  return (
    <PublicPage title="Example calls - CallEnvoy">
      <View className="max-w-read gap-2 pt-8 pb-8 md:pt-12">
        <T v="h1">Example calls</T>
        <T v="soft">Real calls, recorded on our demo phone line. The names are fictional. Press play and follow the call along its line; click a transcript line to jump there.</T>
      </View>
      <ExamplesList />
    </PublicPage>
  );
}
