import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export const getMovieNamesFromPrompt = async (
  userPrompt,
  favoriteMovies = [],
  watchlistMovies = []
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

Instructions:

- The user's current request has the highest priority.
- Use favorite movies as a strong signal of the user's taste.
- Use watchlist movies as an additional signal of the user's interests.
- Recommend movies that match both the current request and the user's preferences.
- Do not recommend movies already present in the user's favorites or watchlist.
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
    .map((movie) => movie.trim())
    .filter(Boolean)
    .slice(0, 5);
};