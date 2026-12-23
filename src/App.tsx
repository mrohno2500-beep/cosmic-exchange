import { useAddress } from '@/hooks/useGlide';
import { useInput } from '@/hooks/useInput';
import { useSound } from '@/sound/useSound';
import { Backdrop } from '@/ui/shell/Backdrop';
import { Cursor } from '@/ui/shell/Cursor';
import { Header } from '@/ui/shell/Header';
import { Menu, SignIn } from '@/ui/shell/Panels';
import { Threshold } from '@/ui/shell/Threshold';
import { Calendar } from '@/ui/sections/Calendar';
import { Close } from '@/ui/sections/Close';
import { Entrance } from '@/ui/sections/Entrance';
import { Hammer } from '@/ui/sections/Hammer';
import { House } from '@/ui/sections/House';
import { Paddle } from '@/ui/sections/Paddle';
import { Rooms } from '@/ui/sections/Rooms';

export function App() {
  useInput();
  useAddress();
  useSound();
  return (
    <>
      <a className="skip" href="#house-title">
        Skip to the content
      </a>
      <Backdrop />
      <Header />
      <main>
        <Entrance />
        <House />
        <Rooms />
        <Calendar />
        <Hammer />
        <Paddle />
      </main>
      <Close />
      <SignIn />
      <Menu />
      <Cursor />
      <Threshold />
    </>
  );
}
