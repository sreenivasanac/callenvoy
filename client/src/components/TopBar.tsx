// The console's navigation: a column at the side from 1024 px, a bar at the top below that.
import { router, usePathname } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useGo, useSession } from '../hooks';
import { useSideNav } from '../theme';
import { useSignOut } from './Account';
import { Button, cx } from './ui';

/** The mark: a phone line's end, a ring with a dot. */
function Mark() {
  return (
    <View className="size-5 flex-none items-center justify-center rounded-full border-3 border-accent" aria-hidden>
      <View className="size-1.5 rounded-full bg-accent" />
    </View>
  );
}

/** The mark and the name, as a link to the start page. */
export function Brand({ home }: { home?: () => void }) {
  return (
    <Pressable role="link" aria-label="CallEnvoy, start page" onPress={home ?? (() => router.push('/'))} className="min-h-10 min-w-0 shrink flex-row items-center gap-2">
      <Mark />
      <Text className="font-display text-heading font-semibold tracking-tight text-ink" numberOfLines={1}>
        CallEnvoy
      </Text>
    </Pressable>
  );
}

/** The bar at the top of every page: the app name (a link to the start page), then `children` (on the right).
 *  `below`: a second row (phone widths). */
export function AppBar({ children, below, home }: { children: ReactNode; below?: ReactNode; home?: () => void }) {
  return (
    // The same column as a page (Screen), so the name lines up with the content under it.
    <View className="border-b border-line bg-bar" role="banner">
      <View className="w-full max-w-content gap-2 self-center px-4 py-2 md:px-6 lg:px-8">
        <View className="flex-row items-center gap-2.5 md:gap-3.5">
          <Brand home={home} />
          {children}
        </View>
        {below}
      </View>
    </View>
  );
}

/** One link in a bar; `on` marks the current page. */
export function BarLink({ label, on, onPress, grow }: { label: string; on?: boolean; onPress: () => void; grow?: boolean }) {
  return (
    <Pressable role="link" aria-current={on ? 'page' : undefined} onPress={onPress} className={cx('group min-h-10 justify-center rounded-control px-2.5 md:px-3.5', grow && 'flex-1', on && 'bg-accent-soft')}>
      <Text className={cx('font-body text-small font-semibold', grow && 'text-center', on ? 'text-accent-ink' : 'text-ink-soft group-hover:text-ink')}>{label}</Text>
    </Pressable>
  );
}

const LINKS = [
  ['/', 'Calls'],
  ['/agents', 'Agents'],
  ['/settings', 'Settings'],
] as const;

function useLinks() {
  const path = usePathname();
  const { me } = useSession();
  const links: (readonly [string, string])[] = me?.is_admin ? [...LINKS, ['/people', 'People']] : [...LINKS];
  const isOn = (href: string) => (href === '/' ? path === '/' || path.startsWith('/calls') || path === '/new' : path.startsWith(href));
  return { links, isOn };
}

/** Console: screen links, New call, and the account menu. The admin also gets People. */
export function TopBar() {
  const go = useGo();
  const { links, isOn } = useLinks();
  const nav = (grow: boolean) => (
    <View className={cx('flex-row items-center gap-1', grow ? 'md:hidden' : 'hidden grow justify-end md:flex')} role="navigation" aria-label="Console">
      {links.map(([href, label]) => (
        <BarLink key={href} label={label} grow={grow} on={isOn(href)} onPress={() => go(href)} />
      ))}
    </View>
  );
  return (
    // The links get their own row on phones.
    <AppBar below={nav(true)} home={() => go('/')}>
      <View className="flex-1 md:hidden" />
      {nav(false)}
      <View>
        <Button label="New call" kind="secondary" size="small" onPress={() => go('/new')} />
      </View>
      <AccountMenu />
    </AppBar>
  );
}

/** 1024 px and wider: the navigation as a column at the left. */
function SideNav() {
  const go = useGo();
  const { me } = useSession();
  const { links, isOn } = useLinks();
  const out = useSignOut();
  return (
    // Scrolls by itself when the window is shorter than the column, so Sign out stays reachable.
    <ScrollView className="w-full max-w-nav grow-0 border-r border-line bg-sunken" contentContainerClassName="min-h-full gap-4 px-3 py-4" role="banner">
      <View className="px-2">
        <Brand home={() => go('/')} />
      </View>
      <Button label="New call" kind="outline" full onPress={() => go('/new')} />
      <View className="gap-0.5" role="navigation" aria-label="Console">
        {links.map(([href, label]) => {
          const on = isOn(href);
          return (
            <Pressable key={href} role="link" aria-current={on ? 'page' : undefined} onPress={() => go(href)} className={cx('min-h-10 justify-center rounded-control px-2.5', on ? 'bg-accent-soft' : 'hover:bg-control')}>
              <Text className={cx('font-body text-small', on ? 'font-semibold text-accent-ink' : 'text-ink-soft')}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
      <View className="flex-1" />
      <View className="gap-1 border-t border-line px-2 pt-3">
        <Text className="font-body text-caption text-ink-muted">Signed in as</Text>
        <Text className="font-body text-small font-semibold text-ink" numberOfLines={1}>
          {me?.email ?? ''}
        </Text>
        <Button label="Sign out" kind="link" onPress={out.ask} />
      </View>
      {out.sheet}
    </ScrollView>
  );
}

/** The console's frame: navigation, then the page. The page keeps its place in the tree at every width, so a
 *  resize or a turned tablet does not remount it (a remount would close a live call's audio). */
export function Shell({ children }: { children: ReactNode }) {
  const side = useSideNav();
  return (
    <View className="flex-1 lg:flex-row">
      {side ? <SideNav /> : <TopBar />}
      <View className="min-w-0 flex-1">{children}</View>
    </View>
  );
}

/** The round button with the first letter of the address: who is signed in, Settings, Sign out. */
function AccountMenu() {
  const { me } = useSession();
  const go = useGo();
  const [open, setOpen] = useState(false);
  const out = useSignOut();
  const email = me?.email ?? '';
  const item = (label: string, onPress: () => void) => (
    <Pressable
      role="menuitem"
      onPress={() => {
        setOpen(false);
        onPress();
      }}
      className="min-h-11 justify-center px-3.5 hover:bg-sunken"
    >
      <Text className="font-body text-small text-ink">{label}</Text>
    </Pressable>
  );
  return (
    <View>
      <Pressable
        role="button"
        aria-label={`Account: ${email}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onPress={() => setOpen(!open)}
        className={cx('size-10 items-center justify-center rounded-full border bg-surface hover:border-accent', open ? 'border-accent' : 'border-edge')}
      >
        <Text className="font-body text-small font-semibold text-ink">{(email[0] ?? '?').toUpperCase()}</Text>
      </Pressable>
      <Modal transparent visible={open} onRequestClose={() => setOpen(false)} animationType="none">
        <Pressable className="absolute inset-0" onPress={() => setOpen(false)} aria-label="Close the account menu" />
        <View className="absolute top-14 right-4 w-64 max-w-9/10 animate-rise rounded-box border border-line bg-surface py-1.5 motion-reduce:animate-none" role="menu" aria-label="Account">
          <View className="mb-1 border-b border-line px-3.5 py-2">
            <Text className="font-body text-caption text-ink-muted">Signed in as</Text>
            <Text className="font-body text-small font-semibold text-ink" numberOfLines={1}>
              {email}
            </Text>
          </View>
          {item('Settings', () => go('/settings'))}
          {item('Sign out', out.ask)}
        </View>
      </Modal>
      {out.sheet}
    </View>
  );
}
