import cors from "cors";
import express from "express";
import { taskRouter } from "./routes/taskRouter";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.use("/tasks", taskRouter);

app.listen(PORT, () => {
    console.log(`Backend running on http://localhost:${PORT}`);
});