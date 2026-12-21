'use client';

import { openWhatsAppShare } from './community';
import ShareGuidance from './share-guidance';

export default function PracticalActivity({ id, topic }) {
  function handleSubmit(event) {
    event.preventDefault();
    const responses = new FormData(event.currentTarget);
    const activity = topic.activity.prompts.map((prompt, index) => (
      `${index + 1}. ${prompt}\n${responses.get(String(index)).trim()}`
    ));
    const documentText = ['Charis Digital Experts Learning Hub', topic.title, 'Practical activity', ...activity].join('\n\n');

    if (event.nativeEvent.submitter?.value === 'share') {
      openWhatsAppShare(documentText);
      return;
    }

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
      <p>Complete the activity as soon as possible. Download or share your answers before leaving this page.</p>
      <form onSubmit={handleSubmit} className="hub-practical">
        {topic.activity.prompts.map((prompt, index) => (
          <label key={prompt}>
            {index + 1}. {prompt}
            <textarea name={String(index)} rows={index === 0 ? 5 : 2} required maxLength={1000} />
          </label>
        ))}
        <div className="hub-actions">
          <button className="hub-button" type="submit" value="download">Download my answers</button>
          <button className="hub-button hub-whatsapp" type="submit" value="share">Share answers on WhatsApp</button>
        </div>
      </form>
      <ShareGuidance />
    </section>
  );
}
