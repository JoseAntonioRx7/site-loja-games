import { Experience } from '../components/experience/Experience'
import { Collection } from '../components/home/Collection'
import { Drops } from '../components/home/Drops'
import { SetupBuilder } from '../components/home/SetupBuilder'
import { Philosophy } from '../components/home/Philosophy'
import { Community } from '../components/home/Community'
import '../styles/shop.css'

export function HomePage() {
  return (
    <>
      <Experience />
      <Collection />
      <Drops />
      <SetupBuilder />
      <Philosophy />
      <Community />
    </>
  )
}
