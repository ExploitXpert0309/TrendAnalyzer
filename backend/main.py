from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
import math
from collections import Counter
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.ensemble import RandomForestClassifier
from sklearn.pipeline import make_pipeline

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 1. Setup Random Forest for Sentiment Analysis
positive_words = ["good", "great", "excellent", "amazing", "beautiful", "fantastic", "best", "love", "happy", "wonderful", "perfect", "awesome", "incredible", "brilliant", "yay", "yes", "win", "excited", "positive", "glad", "joy", "smile", "electric", "champion", "success", "bright", "justice", "equality", "longevity"]
negative_words = ["bad", "terrible", "awful", "worst", "hate", "sad", "angry", "frustrating", "broken", "useless", "disaster", "horrible", "fail", "no", "regret", "disappointed", "poor", "waste", "negative", "cry", "mad", "upset", "contested", "sick", "tired"]
neutral_words = ["okay", "normal", "typical", "average", "fine", "news", "today", "update", "info", "read", "watch", "see", "think", "maybe", "perhaps", "some", "time", "day", "store", "neutral", "well", "so", "policy", "mixed", "streaming", "study", "results"]

MOCK_SENTIMENT_DATA = []
for w in positive_words:
    MOCK_SENTIMENT_DATA.append((f"This is {w}", "positive"))
    MOCK_SENTIMENT_DATA.append((f"I feel {w} about this", "positive"))
    MOCK_SENTIMENT_DATA.append((f"Absolutely {w} experience", "positive"))
for w in negative_words:
    MOCK_SENTIMENT_DATA.append((f"This is {w}", "negative"))
    MOCK_SENTIMENT_DATA.append((f"I feel {w} about this", "negative"))
    MOCK_SENTIMENT_DATA.append((f"Absolutely {w} experience", "negative"))
for w in neutral_words:
    MOCK_SENTIMENT_DATA.append((f"This is {w}", "neutral"))
    MOCK_SENTIMENT_DATA.append((f"I feel {w} about this", "neutral"))
    MOCK_SENTIMENT_DATA.append((f"Just a {w} experience", "neutral"))

# Add original diverse sentences for context
MOCK_SENTIMENT_DATA.extend([
    ("This is the best day of my life, absolutely fantastic!", "positive"),
    ("I love this so much, incredibly beautiful and amazing.", "positive"),
    ("Great experience, highly recommend to everyone.", "positive"),
    ("Happy to see such wonderful progress, great job.", "positive"),
    ("Winning the championship is a dream come true!", "positive"),
    ("Amazing concert, totally electric atmosphere.", "positive"),
    ("Love the new features, so helpful and fast.", "positive"),
    ("I am so excited for this, it looks incredible.", "positive"),
    ("Beautiful weather today, feeling so good.", "positive"),
    ("Absolutely perfect, flawless execution.", "positive"),
    
    ("This is terrible, I hate everything about it.", "negative"),
    ("Worst thing ever, totally broken and useless.", "negative"),
    ("I am so disappointed and angry with this result.", "negative"),
    ("Awful experience, never using this again.", "negative"),
    ("A complete disaster and failure of a product.", "negative"),
    ("I am sick and tired of these constant bugs.", "negative"),
    ("So frustrating, nothing works as expected.", "negative"),
    ("Horrible customer service, completely unhelpful.", "negative"),
    ("I regret buying this, waste of money.", "negative"),
    ("This is the worst idea I have ever heard.", "negative"),
    
    ("It's okay, not bad but not good either.", "neutral"),
    ("Just normal stuff, nothing special happening.", "neutral"),
    ("I read the news today, it was typical.", "neutral"),
    ("Going to the store to buy some groceries.", "neutral"),
    ("The color of the sky is blue.", "neutral"),
    ("Some things changed, some stayed the same.", "neutral"),
    ("Checking my email and drinking coffee.", "neutral"),
    ("The meeting is scheduled for 3 PM.", "neutral"),
    ("This is a random tweet with no strong emotion.", "neutral"),
    ("I am just sitting here waiting.", "neutral"),
])

# Multiply dataset to simulate a slightly larger corpus and prevent zero-frequency bugs
MOCK_SENTIMENT_DATA = MOCK_SENTIMENT_DATA * 10

print("Training Sentiment Random Forest...")
sentiment_pipeline = make_pipeline(
    TfidfVectorizer(max_features=1000, stop_words='english'),
    RandomForestClassifier(n_estimators=100, random_state=42)
)
texts, labels = zip(*MOCK_SENTIMENT_DATA)
sentiment_pipeline.fit(texts, labels)
print("Sentiment Random Forest ready.")

try:
    from bertopic import BERTopic
    print("BERTopic imported successfully.")
except ImportError:
    print("BERTopic not installed properly.")

class AnalyzeRequest(BaseModel):
    sample: List[Dict[str, Any]]
    textCol: str
    likesCol: Optional[str] = None
    monthlyTimeline: Optional[List[Dict[str, Any]]] = None

@app.post("/analyze")
async def analyze(req: AnalyzeRequest):
    tweets = []
    
    for r in req.sample:
        text = str(r.get(req.textCol, ""))
        if len(text.strip()) > 5:
            tweets.append(text)
            
    if not tweets:
        return {"error": "No valid tweets to analyze"}
        
    # --- 1. Sentiment Analysis (Random Forest) ---
    sentiments = sentiment_pipeline.predict(tweets)
    sentiment_counts = Counter(sentiments)
    
    total = len(tweets)
    pos_pct = round(sentiment_counts["positive"] / total * 100) if total else 0
    neg_pct = round(sentiment_counts["negative"] / total * 100) if total else 0
    neu_pct = 100 - pos_pct - neg_pct
    
    sentiment_distribution = {
        "positive": pos_pct,
        "negative": neg_pct,
        "neutral": neu_pct
    }
    
    # --- 2. Clustering (BERTopic) ---
    try:
        from sklearn.feature_extraction.text import CountVectorizer, TfidfVectorizer
        from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS
        from sklearn.cluster import KMeans
        from sklearn.decomposition import TruncatedSVD
        from sklearn.pipeline import make_pipeline
        
        custom_stop_words = list(ENGLISH_STOP_WORDS) + [
            "just", "quot", "amp", "like", "im", "got", "dont", "really", "bad", "good", "time", "day", "today", "going", "sleep", "want", "don", "need", "wish", "people", "know", "think", "make", "new", "right", "way", "say", "did", "let", "ll", "ve", "re", "things", "thing", "look", "yes", "no", "https", "com", "www"
        ]
        
        vectorizer_model = CountVectorizer(stop_words=custom_stop_words)
        
        fast_embedding = make_pipeline(
            TfidfVectorizer(stop_words=custom_stop_words, max_features=5000), 
            TruncatedSVD(n_components=min(50, len(tweets)-1))
        )
        fast_umap = TruncatedSVD(n_components=min(5, len(tweets)-1))
        
        # Force BERTopic to use KMeans to guarantee exactly up to 6 distinct clusters 
        n_clusters = min(6, max(1, len(tweets) // 20))
        if n_clusters < 2 and len(tweets) >= 2:
            n_clusters = 2
            
        cluster_model = KMeans(n_clusters=n_clusters, random_state=42)
        
        topic_model = BERTopic(
            language="english", 
            calculate_probabilities=False, 
            embedding_model=fast_embedding,
            umap_model=fast_umap,
            hdbscan_model=cluster_model,
            vectorizer_model=vectorizer_model
        )
        topics, _ = topic_model.fit_transform(tweets)
        topic_info = topic_model.get_topic_info()
    except Exception as e:
        print(f"BERTopic Error: {e}")
        return {"error": f"BERTopic failed: {str(e)}"}
        
    clusters = []
    all_keywords = []
    used_categories = set()
    
    # Ignore outliers (Topic -1) if possible, unless it's all there is
    valid_topics = topic_info[topic_info['Topic'] != -1]
    if valid_topics.empty:
        valid_topics = topic_info
        
    # Limit to top 6 topics for UI compatibility
    valid_topics = valid_topics.head(6)
        
    for index, row in valid_topics.iterrows():
        topic_id = row['Topic']
        count = row['Count']
        representation = row['Representation'] # list of words
        
        percentage = round((count / total) * 100)
        
        cluster_sentiments = [sentiments[i] for i, t in enumerate(topics) if t == topic_id]
        if not cluster_sentiments:
            cluster_sentiments = ["neutral"]
        c_counts = Counter(cluster_sentiments)
        dom_sentiment = c_counts.most_common(1)[0][0]
        
        score = (c_counts["positive"] - c_counts["negative"]) / max(len(cluster_sentiments), 1)
        
        # Original fallback logic before topic_categories.py was introduced
        name = " & ".join([w.capitalize() for w in representation[:2]]) or "General Discussion"
        final_keywords = representation[:6]
        
        cluster_tweet_indices = [i for i, t in enumerate(topics) if t == topic_id]
        sample_tweets = [tweets[i] for i in cluster_tweet_indices[:2]]
        if not sample_tweets:
            sample_tweets = ["No representative tweets available."]
            
        # Calculate a realistic mock growth rate (-30 to +50 range)
        base_growth = int((percentage / 100) * 45)
        sentiment_factor = score * 25
        growth_rate = int(base_growth + sentiment_factor)
        if growth_rate == 0:
            growth_rate = 3 if dom_sentiment == "positive" else -3
            
        clusters.append({
            "id": int(topic_id),
            "name": name,
            "keywords": final_keywords[:6],
            "tweet_count": int(count),
            "percentage": percentage,
            "sentiment": dom_sentiment,
            "sentiment_score": round(score, 2),
            "trend_direction": "rising" if growth_rate > 5 else "declining" if growth_rate < 0 else "stable",
            "growth_rate": growth_rate,
            "viral_score": min(100, 40 + len(final_keywords) * 5),
            "description": f"Cluster focusing on {', '.join(final_keywords[:3])}.",
            "sample_tweets": sample_tweets
        })
        
    # Build top_keywords directly from the top words of each cluster so it accurately matches the UI
    top_keywords = []
    for c in clusters:
        top_keywords.extend(c["keywords"][:3]) # Top 3 from each cluster
        
    # Remove duplicates while preserving order
    seen = set()
    unique_top_keywords = []
    for k in top_keywords:
        if k not in seen:
            seen.add(k)
            unique_top_keywords.append(k)
        
    # --- 3. Timeline Generation ---
    timeline = []
    if req.monthlyTimeline:
        for idx, t in enumerate(req.monthlyTimeline):
            row = {"period": t.get("period", f"Period {idx}")}
            data_dict = {}
            for ci, c in enumerate(clusters):
                base = round((c["percentage"] / 100) * (t.get("rawCount", 100) / 4))
                wave = 1 + math.sin(idx * (ci + 1.3) * 1.9) * 0.35
                data_dict[c["name"]] = max(1, round(base * wave))
            row["data"] = data_dict
            timeline.append(row)
    else:
        for idx, period in enumerate(["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul"]):
            row = {"period": f"{period} 2024"}
            data_dict = {}
            for ci, c in enumerate(clusters):
                data_dict[c["name"]] = max(1, round(c["percentage"] / 2 * (1 + math.sin(idx + ci))))
            row["data"] = data_dict
            timeline.append(row)
            
    # Normalize percentages to exactly 100
    sum_pct = sum(c["percentage"] for c in clusters)
    if sum_pct > 0 and clusters:
        for c in clusters:
            c["percentage"] = round((c["percentage"] / sum_pct) * 100)

    return {
        "clusters": clusters,
        "timeline": timeline,
        "sentiment_distribution": sentiment_distribution,
        "top_keywords": unique_top_keywords[:15],
        "insights": f"Analyzed {total} tweets using BERTopic and Random Forest. Found {len(clusters)} distinct semantic clusters.",
        "total_analyzed": total
    }

class ViralRequest(BaseModel):
    tweet: str
    clusters: List[Dict[str, Any]]

@app.post("/predict_viral")
async def predict_viral(req: ViralRequest):
    # Sentiment using Random Forest
    sent = sentiment_pipeline.predict([req.tweet])[0]
    
    words_lower = req.tweet.lower().split()
    
    trend_bonus = 0
    matching_trends = []
    
    if req.clusters:
        for c in req.clusters:
            cluster_keywords = [k.lower() for k in c.get("keywords", [])]
            overlap = set(words_lower).intersection(set(cluster_keywords))
            if overlap:
                trend_bonus += len(overlap) * (c.get("percentage", 10) / 2)
                if c.get("name") not in matching_trends:
                    matching_trends.append(c.get("name"))
                    
    # Universal "Power Word" engagement check
    power_words = {"breaking", "shocking", "huge", "amazing", "terrible", "new", "insane", "unbelievable", "wow", "must", "important", "alert", "exclusive", "first", "best", "worst", "never", "always", "finally", "love", "hate", "win"}
    power_bonus = len(set(words_lower).intersection(power_words)) * 10
    
    # Sentiment polarization bonus (highly emotional = more viral)
    sentiment_bonus = 15 if sent in ["positive", "negative"] else 0
                    
    length_bonus = min(15, len(words_lower))
    exclamation_bonus = min(10, req.tweet.count('!') * 5)
    hashtag_bonus = min(10, req.tweet.count('#') * 5)
    trend_bonus = min(35, trend_bonus) # Cap the bonus from trends
    
    base_prob = int(25 + length_bonus + exclamation_bonus + hashtag_bonus + trend_bonus + power_bonus + sentiment_bonus)
    base_prob = min(99, base_prob) # Cap at 99%
    
    engagement = "high" if base_prob > 65 else "medium" if base_prob > 40 else "low"
    
    return {
      "viral_probability": base_prob,
      "engagement_level": engagement,
      "predicted_likes": f"{base_prob * 10}-{base_prob * 30}",
      "predicted_shares": f"{base_prob * 2}-{base_prob * 5}",
      "matching_trends": matching_trends[:3],
      "sentiment": sent,
      "sentiment_score": 0.8 if sent == "positive" else -0.8 if sent == "negative" else 0.1,
      "strengths": ["Length is optimal" if len(words_lower) > 5 else "A bit too short"],
      "weaknesses": ["Needs more hashtags" if req.tweet.count('#') == 0 else "Good use of tags"],
      "suggestions": ["Add a trending hashtag", "Include an image"],
      "verdict": "Decent potential." if base_prob > 50 else "Needs work.",
      "optimal_time": "Weekday 6-8pm",
      "hashtag_suggestions": ["#Trending", "#Viral"]
    }
