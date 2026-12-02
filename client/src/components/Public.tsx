// The frame of the public pages (product page, examples, privacy, terms): the bar, the page column, the footer.
import { router, usePathname } from 'expo-router';
import { type ReactNode, useEffect } from 'react';
import { Linking, ScrollView, Text, View } from 'react-native';
import { useSession } from '../hooks';
import { setTitle } from '../platform/head';
import { useWide } from '../theme';
import { AppBar, BarLink } from './TopBar';
import { track } from '../platform/analytics';
import { Button, T, TextLink } from './ui';

export const REPO_URL = 'https://github.com/sreenivasanac/callenvoy';
const open = (url: string) => void Linking.openURL(url);

/** `onSignIn`: what the Sign in button does (the product page scrolls to its form; other pages go there). */
export function PublicPage({ title, children, onSignIn }: { title: string; children: ReactNode; onSignIn?: () => void }) {
  const { me } = useSession();
  const wide = useWide();
  const path = usePathname();
  useEffect(() => setTitle(title), [title]);
  return (
    <View className="flex-1">
      <AppBar>
        <View className="flex-1" />
        <View className="flex-row items-center" role="navigation" aria-label="Site">
          <BarLink label="Examples" on={path === '/examples'} onPress={() => router.push('/examples')} />
          {wide ? <BarLink label="GitHub" onPress={() => open(REPO_URL)} /> : null}
        </View>
        {me?.signed_in ? (
          <Button label={wide ? 'Open the console' : 'Console'} size="small" onPress={() => router.push('/')} />
        ) : (
          <Button
            label="Sign in"
            kind="secondary"
            size="small"
            onPress={() => {
              track('sign-in');
              (onSignIn ?? (() => router.push('/?signin=1')))();
            }}
          />
        )}
      </AppBar>
      {/* The public pages have no side navigation, so the column sits in the middle. */}
      <ScrollView className="flex-1" contentContainerClassName="w-full max-w-content grow self-center px-4 pb-8 md:px-6">
        <View role="main" className="grow">
          {children}
        </View>
        <View role="contentinfo" className="mt-16 gap-1 border-t border-line pt-4">
          <T v="fine">CallEnvoy is open source and run by one person. It comes with no warranty.</T>
          <View className="flex-row flex-wrap gap-x-4">
            <TextLink label="Examples" onPress={() => router.push('/examples')} />
            <TextLink label="Privacy" onPress={() => router.push('/privacy')} />
            <TextLink label="Terms" onPress={() => router.push('/terms')} />
            <TextLink label="Source code" onPress={() => open(REPO_URL)} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

/** A paragraph with its web addresses as links (the text pages are plain strings). */
function linked(p: string) {
  return p.split(/(https:\/\/[^\s]+[^\s.,)])/).map((part, i) =>
    i % 2 ? (
      <Text key={i} role="link" onPress={() => open(part)} className="font-semibold text-link underline">
        {part}
      </Text>
    ) : (
      part
    ),
  );
}

/** A page of plain text (privacy, terms): a title, a date line, then sections. */
export function TextPage({ title, updated, intro, sections }: { title: string; updated: string; intro: string; sections: [string, string[]][] }) {
  return (
    <PublicPage title={`${title} - CallEnvoy`}>
      <View className="max-w-read gap-6 pt-8 md:pt-12">
        <View className="gap-1">
          <T v="h1">{title}</T>
          <T v="fine">{`Last changed ${updated}`}</T>
        </View>
        <T v="soft">{intro}</T>
        {sections.map(([head, paragraphs]) => (
          <View key={head} className="gap-2 border-t border-line pt-4">
            <T v="h2">{head}</T>
            {paragraphs.map((p) => (
              <T key={p} v="body">
                {linked(p)}
              </T>
            ))}
          </View>
        ))}
      </View>
    </PublicPage>
  );
}
