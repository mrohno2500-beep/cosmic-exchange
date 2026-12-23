import styles from './House.module.css';

const statement = 'Rare things bend the room around them. We built the room.'.split(' ');

export function House() {
  return (
    <section id="house" aria-labelledby="house-title">
      <div className={styles.statement} data-shot="gravity">
        <p className="kindle" data-words>
          {statement.map((word, i) => (
            <span key={i} style={{ '--i': i } as React.CSSProperties}>
              {word}{' '}
            </span>
          ))}
        </p>
      </div>
      <div className={styles.emblem} data-shot="emblem">
        <div className="passage" data-words>
          <h2 id="house-title" tabIndex={-1}>
            One curve holds the house together
          </h2>
          <p>
            Engravers cut curves like this into banknotes, because no hand can copy them. Planets trace them across the sky, seen from a world that is
            moving too.
          </p>
          <p>We call it the rosette. Every room, ring and signature in the house is woven from the same threads.</p>
        </div>
      </div>
    </section>
  );
}
