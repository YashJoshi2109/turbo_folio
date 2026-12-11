import Navbar from '@/components/Navbar';
import Hero from '@/components/Hero';
import About from '@/components/About';
import Experience from '@/components/Experience';
import Projects from '@/components/Projects';
import Lab from '@/components/Lab';
import Skills from '@/components/Skills';
import Contact from '@/components/Contact';
import BuildTour from '@/components/BuildTour';
import Footer from '@/components/Footer';
import Copilot from '@/components/copilot/Copilot';
import RecruiterMatch from '@/components/recruiter/RecruiterMatch';

export default function Home() {
  return (
    <>
      <BuildTour />
      <Navbar />
      <main id="main" className="overflow-x-clip">
        <Hero />
        <About />
        <Experience />
        <Projects />
        <Lab />
        <Skills />
        <Contact />
      </main>
      <Footer />
      <Copilot />
      <RecruiterMatch />
    </>
  );
}
