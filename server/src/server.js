const dns = require("dns");
dns.setServers(["8.8.8.8"]);

require("dotenv").config();

const express = require("express");
const cors = require("cors")
const connectDB = require("./config/db");

const userRoute = require("./routes/userRoute");
const projectRoute = require("./routes/projectRoute");
const taskRoute = require("./routes/taskRoute");
const materialRoute = require("./routes/materialRoute");
const expenseRoute = require("./routes/expenseRoute");
const dashboardRoute = require("./routes/dashboardRoute");
const adminRoute = require("./routes/adminRoutes");
const aiRoute = require("./routes/aiRoute");

const app = express();
connectDB();

app.use(cors())
app.use(express.json());

app.use("/users", userRoute);
app.use("/projects", projectRoute);
app.use("/tasks", taskRoute);
app.use("/materials", materialRoute);
app.use("/expenses", expenseRoute);
app.use("/dashboard", dashboardRoute);
app.use("/admin", adminRoute);
app.use("/ai", aiRoute);

app.get("/", (req, res) => {
  res.json({ msg: "Hello From AI Construction Project & Material Planner" });
});

const PORT = process.env.PORT;
app.listen(PORT, (err) => {
  err ? console.log(err) : console.log(`Server is Running at Port ${PORT}`);
});
