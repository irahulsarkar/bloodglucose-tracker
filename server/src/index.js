import app from './app.js';

for (const name of ['DATABASE_URL', 'JWT_SECRET']) {
  if (!process.env[name]) throw new Error(`${name} is missing. See .env.example.`);
}

const port = process.env.PORT || 4000;
app.listen(port, (error) => {
  if (error) throw error;
  console.log(`Sweety API running on http://localhost:${port}`);
});
