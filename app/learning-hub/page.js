import courses from './courses.json';
import Assessment from './assessment';
import PracticalActivity from './practical-activity';
import Dashboard from './dashboard';
import './hub.css';

export const metadata = {
  title: 'Charis Digital Experts Learning Hub',
  description: 'Study topic-by-topic lessons, practise digital skills and take assessments with instant feedback.',
};

const communityUrl = 'https://chat.whatsapp.com/DJXhLhiqPSe0dHIg5471eN?s=cl&p=a&iam=2';

function LessonBlock({ lines }) {
  if (lines.every(line => line.startsWith('- '))) {
    return <ul>{lines.map(line => <li key={line}>{line.slice(2)}</li>)}</ul>;
  }
  return <p>{lines.join(' ')}</p>;
}

function TopicView({ course, topic, index, children }) {
  return (
    <article className="hub-topic">
      <header className="hub-topic-heading">
        <p>{course.title} · Topic {index + 1}</p>
        <h2>{topic.title}</h2>
      </header>
      {children}
    </article>
  );
}

export default function LearningHub() {
  const groups = [{ title: 'Learning Hub', links: [{ id: 'courses', label: 'Courses & topics' }] }];
  const panels = {
    courses: (
      <>
        <header className="hub-page-heading">
          <h2>Courses and topics</h2>
          <p>Choose a topic to start learning.</p>
        </header>
        <div className="hub-course-list">
          {courses.map(course => (
            <section className="hub-topic hub-course" key={course.id}>
              <h3>{course.title}</h3>
              {course.topics.map((topic, index) => (
                <div className="hub-course-row" key={topic.id}>
                  <div>
                    <p>Topic {index + 1} · {topic.level} · {topic.duration}</p>
                    <h4>{topic.title}</h4>
                  </div>
                  <a className="hub-button" href={`#${course.id}-${topic.id}-lesson`}>Open lesson <span aria-hidden="true">→</span></a>
                </div>
              ))}
            </section>
          ))}
        </div>
      </>
    ),
  };

  for (const course of courses) {
    const links = [];
    course.topics.forEach((topic, index) => {
      const prefix = `${course.id}-${topic.id}`;
      const lesson = `${prefix}-lesson`;
      const practical = `${prefix}-practical`;
      const assessment = `${prefix}-assessment`;
      const topicLabel = course.topics.length > 1 ? `Topic ${index + 1} · ` : '';
      links.push(
        { id: lesson, label: `${topicLabel}Lesson` },
        { id: practical, label: `${topicLabel}Practical activity` },
        { id: assessment, label: `${topicLabel}Assessment` },
      );
      panels[lesson] = (
        <TopicView course={course} topic={topic} index={index}>
          <section className="hub-lesson">
            <h3>Lesson</h3>
            {topic.sections.map(section => (
              <div key={section.title}>
                <h4>{section.title}</h4>
                {section.blocks.map((lines, blockIndex) => <LessonBlock key={blockIndex} lines={lines} />)}
              </div>
            ))}
            <a className="hub-button" href={`#${practical}`}>Continue to practical activity</a>
          </section>
        </TopicView>
      );
      panels[practical] = (
        <TopicView course={course} topic={topic} index={index}>
          <PracticalActivity id={`${practical}-form`} topic={topic} />
        </TopicView>
      );
      panels[assessment] = (
        <TopicView course={course} topic={topic} index={index}>
          <Assessment id={`${assessment}-form`} rounds={topic.rounds} />
        </TopicView>
      );
    });
    groups.push({ title: course.title, links });
  }

  groups.push({ title: 'Community', links: [{ id: 'community', label: 'Learning Community' }] });
  panels.community = (
    <>
      <header className="hub-page-heading">
        <h2>Learning Community</h2>
        <p>Connect with other Charis learners on WhatsApp.</p>
      </header>
      <section className="hub-topic hub-course">
        <h3>Charis Learning Community</h3>
        <p>Ask questions, discuss lessons, and share what you’re working on.</p>
        <a className="hub-button hub-whatsapp" href={communityUrl}>Join on WhatsApp <span aria-hidden="true">↗</span></a>
      </section>
    </>
  );

  return <Dashboard groups={groups} panels={panels} />;
}
