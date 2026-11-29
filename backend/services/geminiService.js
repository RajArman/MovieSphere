import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export const getMovieNamesFromPrompt = async (
  userPrompt,
  favoriteMovies = [],
  watchlistMovies = [],
  likedRatedMovies = [],
  dislikedRatedMovies = []
) => {
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
  });

  const prompt = `
You are a personalized movie recommendation assistant.

The user's current request is:
${userPrompt}

Movies the user has added to favorites:
${favoriteMovies.length > 0 ? favoriteMovies.join(", ") : "None"}

Movies in the user's watchlist:
${watchlistMovies.length > 0 ? watchlistMovies.join(", ") : "None"}

Movies the user rated highly (4-5 stars):
${likedRatedMovies.length > 0 ? likedRatedMovies.join(", ") : "None"}

Movies the user rated poorly (1-2 stars):
${dislikedRatedMovies.length > 0 ? dislikedRatedMovies.join(", ") : "None"}

Instructions:

- The user's current request has the highest priority.
- Use favorite movies as a strong signal of the user's taste.
- Use watchlist movies as an additional signal of the user's interests.
- Use highly rated movies as a strong signal of taste; avoid movies similar to poorly rated ones.
- Recommend movies that match both the current request and the user's preferences.
- Do not recommend movies the user has already favorited, watchlisted or rated.
- Return only 5 movie names.
- Do not add numbering.
- Do not add explanations.
- Do not add extra text.
`;

  const result = await model.generateContent(prompt);
  const response = await result.response;
  const text = response.text();

  return text
    .split("\n")
    .map((movie) => movie.replace(/^\s*(?:\d+[.)]|[-*])\s*/, "").trim())
    .filter(Boolean)
    .slice(0, 5);
};

export const parseNaturalLanguageMovieSearch = async (userPrompt) => {
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
  });

  const prompt = `
Convert the user's movie search request into JSON filters.

User request:
${userPrompt}

Return ONLY valid JSON in this exact format:

{
  "genres": [],
  "yearFrom": null,
  "yearTo": null,
  "minRating": null,
  "minRuntime": null,
  "maxRuntime": null,
  "sortBy": "popularity.desc"
}

Rules:
- genres must contain genre names such as "Thriller", "Comedy", "Action", "Horror", "Drama", "Science Fiction", "Animation", "Romance", "Mystery", "Adventure".
- yearFrom and yearTo must be numbers or null.
- minRating must be a number or null.
- runtime values must be minutes or null.
- Do not include markdown.
- Do not include explanations.
`;

  const result = await model.generateContent(prompt);
  const response = await result.response;

  let text = response.text().trim();

  text = text
    .replace(/```json/g, "")
    .replace(/```/g, "")
    .trim();

  return JSON.parse(text);
};