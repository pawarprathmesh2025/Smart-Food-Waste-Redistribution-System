
import { useState } from "react";

import {
  getDemandPrediction,
  getWasteRiskPrediction,
  getMatchRanking,
} from "../../services/predictionService";

function AITest() {
  const [results, setResults] = useState({});
  const [loading, setLoading] = useState("");

  const testDemand = async () => {
    setLoading("demand");

    try {
      const result = await getDemandPrediction({
        area_id: "area_1",
        food_type: "vegetables",
        day_of_week: 6,
        month: 1,
        available_quantity_kg: 10,
      });

      setResults((prev) => ({ ...prev, demand: result }));
    } catch (error) {
      console.error("Demand error:", error.response?.data || error.message);
      setResults((prev) => ({
        ...prev,
        demand: error.response?.data || error.message,
      }));
    } finally {
      setLoading("");
    }
  };

  const testWasteRisk = async () => {
    setLoading("waste");

    try {
      const result = await getWasteRiskPrediction({
        food_type: "Cooked Meals",
        quantity_kg: 1,
        shelf_life_hours: 0,
        demand_kg: 0,
      });

      setResults((prev) => ({ ...prev, waste: result }));
    } catch (error) {
      console.error("Waste error:", error.response?.data || error.message);
      setResults((prev) => ({
        ...prev,
        waste: error.response?.data || error.message,
      }));
    } finally {
      setLoading("");
    }
  };

  const testMatching = async () => {
    setLoading("matching");

    try {
      const result = await getMatchRanking({
        food_type: "Cooked Meals",
        available_quantity_kg: 10,
        recipients: [
          {
            recipient_id: "R001",
            name: "Community Kitchen",
            accepted_food_types: ["Cooked Meals"],
            required_quantity_kg: 5,
            capacity_kg: 20,
            distance_km: 2,
            people_served: 50,
            urgency_hours: 2,
          },
        ],
      });

      setResults((prev) => ({ ...prev, matching: result }));
    } catch (error) {
      console.error("Matching error:", error.response?.data || error.message);
      setResults((prev) => ({
        ...prev,
        matching: error.response?.data || error.message,
      }));
    } finally {
      setLoading("");
    }
  };

  return (
    <div style={{ padding: "30px" }}>
      <h1>AI Integration Testing</h1>

      <button onClick={testDemand} disabled={!!loading}>
        {loading === "demand" ? "Testing..." : "Test Demand Prediction"}
      </button>

      <button onClick={testWasteRisk} disabled={!!loading}>
        {loading === "waste" ? "Testing..." : "Test Waste Risk"}
      </button>

      <button onClick={testMatching} disabled={!!loading}>
        {loading === "matching" ? "Testing..." : "Test Food Matching"}
      </button>

      <h2>Prediction Results</h2>

      <pre style={{ background: "#eee", padding: "15px", overflow: "auto" }}>
        {JSON.stringify(results, null, 2)}
      </pre>
    </div>
  );
}

export default AITest;
