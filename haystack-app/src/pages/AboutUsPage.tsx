import "./styles/FormPage.css";
import "../features/ui/styles/LinedPaper.scss";


export function AboutUsPage() {
  return (
  <div className="form-page">

    <section className="form-section">
      <h1>What is Haystack?</h1>  

          <p className="lined-paper relative">
          <strong>Our goal is simple:</strong> to connect viewers with creators making thoughtful, original work.
          <br></br>
          As fans of online auteur video, we are frustrated by platforms that prioritize engagement over quality, 
          creating incentives for overwork, clickbait, and sensationalism.
          <br></br>
          <strong>We hope to help good, honest work rise above the slop.</strong>
          </p>
    </section>

    <section className="form-section">
      <h1>We believe that</h1>  
        
          <ul className="lined-paper relative about-checklist" role="list">
            <li>Art should be human</li>
            <li>Our time should be respected</li>
            <li>Sensationalism is cheap</li>
          </ul>
        
    </section>

 <h1>How we curate</h1>
  <div className="qa-container">
    <div className="qa-box">
      <article>
        <h2>How creators are added</h2>   
        <p>Community curators submit creators for consideration.
          It is the role of our curators to check one another's work
          and ensure creators meet our standards.
        </p>
        
        <h2>How curators are selected</h2>   
        <p>Curators are often creators themselves, or viewers who have dedicated
          significant time to understanding the landscape of online video.
        </p>
      </article>
    </div>

    <div className="qa-box">
      <article>
        <h2>What we're looking for</h2>
        <p>We prioritize creators who:</p>
        <ul className="lined-paper relative small about-checklist" role="list">
          <li>Demonstrate a commitment to quality and originality</li>
          <li>Have a clear and authentic voice</li>
        </ul>
      </article>
    </div>

    <div className="qa-box">
      <article>
        <h2>Disqualifying Criteria</h2>
        <p>A creator may be excluded or removed if they:</p>
        <ul className="lined-paper relative small about-checklist about-checklist-disqualifying" role="list">
          <li>Utilize AI-generated visuals, audio, or text</li>
          <li>Plagiarize or duplicate content</li>
          <li>Spread dis/misinformation</li>
          <li>Harass or threaten individuals or communities</li>
          <li>Promote hateful or dehumanizing views toward people or groups</li>
          <li>Have a pattern of misconduct that conflicts with the values of this community</li>
          <li>Manipulate, deceive, or exploit their audience</li>
        </ul>

        <p>Decisions are made based on patterns of behavior, context, and accountability – not isolated moments.</p>
      </article>
    </div>  
  </div>

    <section className="form-section" aria-labelledby="homepage-algorithm-heading">
      <h1 id="homepage-algorithm-heading">How does our algorithm work?</h1>
      <p>
        The homepage starts with videos from our curated catalog that match your active filters.
        In the main feed, we shuffle the creator order and pick one video per creator in each round
        until the grid fills. If you turn on the Watch Later filter, we pick from your Watch Later playlist.
      </p>
      <p>
        If a video appears in your homepage grid three times without you opening it, other matching
        videos get priority for your next 10 homepage visits or refreshes. That video can still appear
        if there’s room in the grid. Opening it resets the count toward that limit and restores
        its usual priority on future visits. This rule applies only to the homepage.
      </p>
    </section>
</div>
  );
};
