import Hero from "@/components/sections/Hero";
import About from "@/components/sections/About";
import Projects from "@/components/sections/Projects";
import Contact from "@/components/sections/Contact";

export default function Home() {
  return (
    <main className="w-full py-8 px-4 flex flex-col items-center gap-8">
      <Hero />
      <About />
      <Projects />
      <Contact />
    </main>
  );
}