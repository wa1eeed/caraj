import { redirect } from 'next/navigation';

// Placeholder: the marketing Main is ported faithfully from Main.dc.html in a
// follow-up (see NOTES). For now the root sends visitors to sign-in.
export default function Home() {
  redirect('/login');
}
