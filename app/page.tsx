import ContactScene from "@/components/exploded/ContactScene"
import ExplodedPage from "@/components/exploded/ExplodedPage"
import About from "@/components/sections/About"
import HowBuilt from "@/components/sections/HowBuilt"
import Playground from "@/components/sections/Playground"
import Work from "@/components/sections/Work"

export default function Home() {
  return (
    <main id="main" tabIndex={-1}>
      <ExplodedPage />
      <Work />
      <Playground />
      <HowBuilt />
      <About />
      <ContactScene />
    </main>
  )
}
