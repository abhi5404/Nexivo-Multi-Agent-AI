import "./config/env.js";
import express from "express";
import connectDB from "./config/db.js";
import router from "./routes/agent.route.js";

const port = process.env.PORT || 5000;
const app = express();


app.use(express.json());
app.use("/",router);

connectDB();


app.get("/", (req, res) => {
  res.send("Agent service is running");
});

app.use((err, req, res, next) => {
  console.error("Unhandled request error:", err);

  if (res.headersSent) {
    return next(err);
  }

  const errorStatus = err.statusCode || err.status;
  const statusCode =
    Number.isInteger(errorStatus) && errorStatus >= 400 && errorStatus < 600
      ? errorStatus
      : 500;

  res.status(statusCode).json({
    success: false,
    message: statusCode < 500 ? err.message : "Internal server error",
  });
});

app.listen(port, () => {
  console.log(`Agent service is running on port ${port}`);
});
