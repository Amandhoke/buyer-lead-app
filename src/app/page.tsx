import { redirect } from 'next/navigation'

export default function Home() {
  // Redirect to buyers page
  redirect('/buyers')
}
