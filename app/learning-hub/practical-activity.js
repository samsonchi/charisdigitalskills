'use client';

export default function PracticalActivity({ id, topic }) {
  function download(event) {
    event.preventDefault();
    const responses = new FormData(event.currentTarget);
    const activity = topic.activity.prompts.map((prompt, index) => (
      `${index + 1}. ${prompt}\n${responses.get(String(index)).trim()}`
    ));
    const documentText = ['Charis Digital Experts Learning Hub', topic.title, 'Practical activity', ...activity].join('\n\n');
    const url = URL.createObjectURL(new Blob([documentText], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${topic.id}-practical-activity.txt`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section id={id} className="hub-panel" aria-labelledby={`${id}-heading`}>
      <h3 id={`${id}-heading`}>Practical activity</h3>
      <p>{topic.activity.intro}</p>
      <p>Complete the activity within seven days. Download a copy of your answers before leaving this page.</p>
      <form onSubmit={download} className="hub-practical">
        {topic.activity.prompts.map((prompt, index) => (
          <label key={prompt}>
            {index + 1}. {prompt}
            <textarea name={String(index)} rows={2} required maxLength={2000} />
          </label>
        ))}
        <button className="hub-button" type="submit">Download my answers</button>
      </form>
    </section>
  );
}
