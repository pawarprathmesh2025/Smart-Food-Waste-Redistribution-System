import joblib

model = joblib.load("models/demand_model.joblib")

print("Model loaded successfully!")
print(model)