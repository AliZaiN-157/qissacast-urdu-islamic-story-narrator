import { createApp } from "./src/narration.js";

const port = process.env.PORT || 3000;
const app = createApp();

app.listen(port, () => {
  console.log(`Urdu story narrator running at http://localhost:${port}`);
});
