
import "dotenv/config";

import app from "./app.js";
import donorRoutes from "./routes/donorRoutes.js";

const PORT = process.env.PORT || 5000;

app.use("/api/donor", donorRoutes);

console.log("JWT_SECRET loaded:", Boolean(process.env.JWT_SECRET));

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
