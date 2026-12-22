import { useState } from "react";
import { Minus, Plus } from "lucide-react";

// Three jobs enter the same queue at zero. Ignore switching overhead.
const jobs = [5, 3, 2];
const maximum = Math.max(...jobs);
const duration = jobs.reduce((sum, job) => sum + job, 0);

function roundRobin(slice: number) {
  const turns: { job: number; time: number }[] = [];
  for (let elapsed = 0; elapsed < maximum; elapsed += slice) {
    jobs.forEach((required, job) => {
      if (required > elapsed)
        turns.push({ job, time: Math.min(required - elapsed, slice) });
    });
  }
  return turns;
}

export function SchedulingLesson() {
  const [slice, setSlice] = useState(2);
  const timeline = roundRobin(slice);
  const changes = timeline.filter(
    (turn, i) => i > 0 && timeline[i - 1].job !== turn.job,
  ).length;
  return (
    <section
      id="workspace-tour"
      className="mini-lesson landing-section"
      aria-labelledby="lesson-title"
    >
      <div className="wrap">
        <div className="lesson-spread">
          <div>
            <span className="lesson-label">
              Mini lesson · Operating systems
            </span>
            <h2 id="lesson-title">
              Who gets the
              <br />
              <em>next turn?</em>
            </h2>
            <p>
              In round-robin scheduling, each job gets a short turn on the
              processor. If it still needs time, it goes to the back of the
              queue.
            </p>
            <p>
              Three jobs arrive together. Change the time slice to see how often
              the processor switches jobs.
            </p>
          </div>
          <figure>
            <img
              src="/processor.svg"
              loading="lazy"
              width="460"
              height="330"
              alt="Exploded view of the layers of a processor"
            />
            <figcaption>
              Fig. 01 <span /> The processor
            </figcaption>
          </figure>
        </div>
        <div className="lesson-lab">
          <div className="slice-control">
            <label htmlFor="time-slice">Time slice</label>
            <output htmlFor="time-slice">{slice} ms</output>
            <div>
              <button
                aria-label="Decrease time slice"
                disabled={slice === 1}
                onClick={() => setSlice(slice - 1)}
              >
                <Minus size={16} />
              </button>
              <input
                id="time-slice"
                type="range"
                min="1"
                max={maximum}
                step="1"
                value={slice}
                onChange={(e) => setSlice(e.currentTarget.valueAsNumber)}
                aria-valuetext={slice + " milliseconds"}
              />
              <button
                aria-label="Increase time slice"
                disabled={slice === maximum}
                onClick={() => setSlice(slice + 1)}
              >
                <Plus size={16} />
              </button>
            </div>
          </div>
          <div className="schedule">
            <div className="job-key">
              {jobs.map((time, job) => (
                <span key={job} data-job={job}>
                  {String.fromCharCode(65 + job)} · {time} ms
                </span>
              ))}
            </div>
            <ol aria-label="Execution order">
              {timeline.map(({ job, time }, index) => (
                <li key={index} data-job={job} style={{ flex: time }}>
                  {String.fromCharCode(65 + job)}
                  <span className="visually-hidden">
                    {" "}
                    for {time} milliseconds
                  </span>
                </li>
              ))}
            </ol>
            <p aria-live="polite">
              {changes} job switches in {duration} ms, ignoring switching
              overhead.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
