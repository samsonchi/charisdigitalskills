'use client';

import { useRef, useState } from 'react';

export default function Assessment({ id, rounds }) {
  const [roundIndex, setRoundIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const heading = useRef(null);
  const round = rounds[roundIndex];
  const questions = rounds.flatMap(item => item.questions);
  const correctCount = questions.filter(question => answers[question.id] === question.answer).length;
  const lastRound = roundIndex === rounds.length - 1;

  function moveToRound(index) {
    setRoundIndex(index);
    heading.current?.focus();
  }

  function submitRound(event) {
    event.preventDefault();
    if (lastRound) {
      setSubmitted(true);
      heading.current?.focus();
    } else {
      moveToRound(roundIndex + 1);
    }
  }

  function retry() {
    setAnswers({});
    setSubmitted(false);
    moveToRound(0);
  }

  return (
    <section id={id} className="hub-panel" aria-labelledby={`${id}-heading`}>
      <h3 id={`${id}-heading`} tabIndex={-1} ref={heading}>Topic assessment</h3>
      {submitted ? (
        <>
          <p className="hub-score" role="status">
            Score <strong>{correctCount} / {questions.length}</strong> ({Math.round(100 * correctCount / questions.length)}%)
          </p>
          <button className="hub-button" type="button" onClick={retry}>Retake assessment</button>
          <h4>Review your answers</h4>
          {rounds.map(item => (
            <details className="hub-review" key={item.number}>
              <summary>Round {item.number} · {item.title}</summary>
              <ol start={item.questions[0].id}>
                {item.questions.map(question => {
                  const correct = answers[question.id] === question.answer;
                  return (
                    <li key={question.id}>
                      <strong>{question.prompt}</strong>
                      <p><b>{correct ? 'Correct' : 'Incorrect'}</b> · Your answer was {question.options[answers[question.id]]}.</p>
                      {!correct && <p>Correct answer · {question.options[question.answer]}</p>}
                      <p>{question.feedback}</p>
                    </li>
                  );
                })}
              </ol>
            </details>
          ))}
        </>
      ) : (
        <>
          <p>Answer all {questions.length} questions to get your score and feedback.</p>
          <p className="hub-round" aria-live="polite">Round {roundIndex + 1} of {rounds.length} · {round.title}</p>
          <form onSubmit={submitRound}>
            {round.questions.map(question => (
              <fieldset className="hub-question" key={question.id}>
                <legend>{question.id}. {question.prompt}</legend>
                {question.options.map((option, index) => (
                  <label className="hub-option" key={option}>
                    <input
                      type="radio"
                      name={`${id}-${question.id}`}
                      required
                      checked={answers[question.id] === index}
                      onChange={() => setAnswers(previous => ({ ...previous, [question.id]: index }))}
                    />
                    <span>{option}</span>
                  </label>
                ))}
              </fieldset>
            ))}
            <div className="hub-actions">
              {roundIndex > 0 && <button className="hub-button hub-secondary" type="button" onClick={() => moveToRound(roundIndex - 1)}>Previous round</button>}
              <button className="hub-button" type="submit">{lastRound ? 'Grade assessment' : 'Next round'}</button>
            </div>
          </form>
        </>
      )}
    </section>
  );
}
