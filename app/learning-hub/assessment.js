'use client';

import { useRef, useState } from 'react';
import { openWhatsAppShare } from './community';
import ShareGuidance from './share-guidance';

function isCorrect(question, answer) {
  if (question.type === 'tools') {
    const normalized = ` ${answer.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;
    const recognizedTools = question.acceptedTools.filter(aliases => aliases.some(alias => (
      normalized.includes(` ${alias.toLowerCase()} `)
    )));
    return recognizedTools.length >= 2;
  }
  return answer === question.answer;
}

export default function Assessment({ id, rounds, topicTitle }) {
  const [roundIndex, setRoundIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const heading = useRef(null);
  const round = rounds[roundIndex];
  const questions = rounds.flatMap(item => item.questions);
  const gradedQuestions = questions.filter(question => question.type !== 'reflection');
  const correctCount = gradedQuestions.filter(question => (
    answers[question.id] !== undefined && isCorrect(question, answers[question.id])
  )).length;
  const score = `${correctCount} / ${gradedQuestions.length} (${Math.round(100 * correctCount / gradedQuestions.length)}%)`;
  const lastRound = roundIndex === rounds.length - 1;

  function saveAnswer(questionId, answer) {
    setAnswers(previous => ({ ...previous, [questionId]: answer }));
  }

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
            Score <strong>{score}</strong>
          </p>
          <p>The open-ended question is for reflection and is excluded from the score.</p>
          <div className="hub-actions">
            <button className="hub-button hub-whatsapp" type="button" onClick={() => openWhatsAppShare(
              `Charis Digital Experts Learning Hub\n${topicTitle}\nAssessment score: ${score}`
            )}>Share score on WhatsApp</button>
            <button className="hub-button hub-secondary" type="button" onClick={retry}>Retake assessment</button>
          </div>
          <ShareGuidance />
          <h4>Review your answers</h4>
          {rounds.map(item => (
            <details className="hub-review" key={item.number}>
              <summary>Round {item.number} · {item.title}</summary>
              <ol start={item.questions[0].id}>
                {item.questions.map(question => {
                  const answer = answers[question.id];
                  if (question.type === 'reflection') {
                    return (
                      <li key={question.id}>
                        <strong>{question.prompt}</strong>
                        <p>Your response · {answer}</p>
                        <p>Check that your response explains what the app does and what problem it solves.</p>
                      </li>
                    );
                  }
                  const correct = isCorrect(question, answer);
                  const response = question.options ? question.options[answer] : answer;
                  const expected = question.options
                    ? question.options[question.answer]
                    : `Any two of ${question.acceptedTools.map(aliases => aliases[0]).join(', ')}.`;
                  return (
                    <li key={question.id}>
                      <strong>{question.prompt}</strong>
                      <p><b>{correct ? 'Correct' : 'Incorrect'}</b> · Your response · {response}</p>
                      {!correct && <p>Correct answer · {expected}</p>}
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
          <p>Answer all {questions.length} questions. The first {gradedQuestions.length} count toward your score. The final question is for reflection.</p>
          <p className="hub-round" aria-live="polite">Round {roundIndex + 1} of {rounds.length} · {round.title}</p>
          <form onSubmit={submitRound}>
            {round.questions.map(question => (
              <fieldset className="hub-question" key={question.id}>
                <legend>{question.id}. {question.prompt}</legend>
                {question.options ? question.options.map((option, index) => (
                  <label className="hub-option" key={option}>
                    <input
                      type="radio"
                      name={`${id}-${question.id}`}
                      required
                      checked={answers[question.id] === index}
                      onChange={() => saveAnswer(question.id, index)}
                    />
                    <span>{option}</span>
                  </label>
                )) : (
                  <label className="hub-written-answer">
                    Your response
                    <textarea
                      name={`${id}-${question.id}`}
                      value={answers[question.id] ?? ''}
                      onChange={event => {
                        event.target.setCustomValidity(event.target.value.trim() ? '' : 'Enter a response.');
                        saveAnswer(question.id, event.target.value);
                      }}
                      required
                      maxLength={1000}
                      rows={3}
                    />
                  </label>
                )}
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
