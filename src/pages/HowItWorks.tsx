import { ButtonLink } from '../components/ui'

const SECTIONS: { title: string; body: string }[] = [
  {
    title: 'Where it comes from',
    body: 'The Mandala Chart is a Japanese planning tool. It was made famous by Hiroaki Harada\'s "Open Window 64" method and by baseball star Shohei Ohtani, who filled one in at 16 with the goal of being the first draft pick for 8 professional teams. He later became one of the best players in the world.',
  },
  {
    title: '1 goal → 8 areas → 64 actions',
    body: 'Your big goal sits in the centre. Around it you choose 8 areas that support it. Each area becomes the centre of its own small grid, with 8 concrete actions around it. A vague dream turns into 64 things you can actually do.',
  },
  {
    title: 'It keeps your life in balance',
    body: 'Because you have to fill all 8 areas, you plan beyond the obvious. Ohtani didn\'t only plan "pitch speed". He also wrote "mental toughness", "character" and even "luck" (picking up litter, being kind to umpires). Areas like sleep, time and mindset are often what make the difference.',
  },
  {
    title: 'Specific actions beat good intentions',
    body: 'Research on goal setting shows that specific goals work better than "do your best". Research on "implementation intentions" shows that deciding when and where you will act makes you far more likely to follow through. "Block 30 minutes a day before work" works better than "work on it more".',
  },
  {
    title: 'Seeing it every day keeps you focused',
    body: 'A printed chart on your wall reminds you of your goal every day. Print a clean version for motivation, or a version with tick boxes to track by hand.',
  },
  {
    title: 'Review weekly, improve continuously',
    body: 'Kaizen means "continuous improvement". A 5-minute review each week shows you what is working, what you are avoiding, and which actions to make smaller or swap. Your chart grows with you.',
  },
]

const TIPS = [
  'Start actions with a verb: "walk", "write", "ask", "book".',
  'Make them small enough to start today.',
  'Add a number or a time: "3 times a week", "by March 31".',
  'Mark repeating actions as habits so you can track them weekly.',
  'Don\'t worry about filling all 64 boxes on day one. Even 20 good actions is a great start.',
]

export default function HowItWorks() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-extrabold">How the Mandala Chart works</h1>
      <p className="mt-2 text-lg text-muted">A simple Japanese method for turning one big goal into small steps.</p>

      <div className="mt-8 space-y-4">
        {SECTIONS.map((s, i) => (
          <section key={s.title} className="flex gap-4 rounded-3xl border border-line bg-white p-5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-berry font-extrabold text-white">{i + 1}</span>
            <div>
              <h2 className="font-extrabold">{s.title}</h2>
              <p className="mt-1 text-muted">{s.body}</p>
            </div>
          </section>
        ))}
      </div>

      <div className="mt-8 rounded-3xl bg-k-yellow/60 p-6">
        <h2 className="font-extrabold">Tips for writing good actions</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5">
          {TIPS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>

      <div className="mt-8 text-center">
        <ButtonLink to="/new" variant="primary" className="px-6 py-3 text-lg">Create a goal</ButtonLink>
      </div>
    </div>
  )
}
