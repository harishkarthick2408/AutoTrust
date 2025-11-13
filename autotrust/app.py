from flask import Flask, request, jsonify, render_template, send_from_directory
from flask_cors import CORS

app = Flask(__name__, static_url_path='/static', static_folder='static')
CORS(app, resources={
    r"/*": {
        "origins": ["http://127.0.0.1:5500", "http://localhost:5500"],
        "methods": ["GET", "POST", "OPTIONS"],
        "allow_headers": ["Content-Type"]
    }
})

# Serve static files
@app.route('/static/<path:filename>')
def serve_static(filename):
    return send_from_directory('static', filename)

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/predict', methods=['POST'])
def predict():
    try:
        # Get input data
        data = request.json
        print("Received data:", data)  # Debug print
        
        # Extract the required fields
        vehicle_age = int(data['vehicle_age'])
        service_history = int(data['service_history'])  # Number of services
        tire_condition = data['tire_condition']
        owner_type = data['owner_type']
        odometer_reading = int(data.get('odometer_reading', 0))
        
        # Initialize variables for analysis
        suspicious_reasons = []
        
        # Get number of owners from owner_type and convert to numeric
        owner_map = {"First": 1, "Second": 2, "Third": 3, "Fourth": 4, "Fifth+": 5}
        owner_number = owner_map.get(owner_type, 1)
        
        # Calculate expected values
        expected_services = max(1, vehicle_age // 2)  # Expect service every 2 years minimum
        expected_mileage = vehicle_age * 15000  # Expected 15,000 km per year
        mileage_diff = abs(odometer_reading - expected_mileage)
        mileage_variance = (mileage_diff / expected_mileage) * 100 if expected_mileage > 0 else 0
        
        # Initialize risk score (0-100 scale)
        risk_score = 0
        
        # 1. Age Factor (0-25 points)
        if vehicle_age > 10:
            age_score = 25
        else:
            age_score = (vehicle_age * 2.5)
        risk_score += age_score
        
        # 2. Ownership Factor (0-25 points)
        owner_score = min(25, (owner_number - 1) * 12.5)
        risk_score += owner_score
        
        # 3. Service History Factor (0-25 points)
        if service_history >= expected_services:
            service_score = 0  # Good service history
        else:
            service_score = 25 * (1 - (service_history / expected_services))
        risk_score += service_score
        
        # 4. Mileage and Condition Factor (0-25 points)
        condition_score = 0
        if tire_condition == "Poor":
            condition_score += 15
        if mileage_variance > 30:  # If mileage differs by more than 30%
            condition_score += 10
        risk_score += min(25, condition_score)
        
        # Determine result based on risk score
        if risk_score >= 70:
            result = "FRAUDULENT"
            suspicious_reasons.append(f"High risk score: {risk_score:.1f}/100")
            if age_score > 15:
                suspicious_reasons.append(f"Vehicle age ({vehicle_age} years) is concerning")
            if owner_score > 12.5:
                suspicious_reasons.append(f"Multiple owners ({owner_number}) is suspicious")
            if service_score > 15:
                suspicious_reasons.append(f"Insufficient service history (Expected {expected_services}, Found {service_history})")
            if condition_score > 15:
                suspicious_reasons.append(f"Poor condition and mileage variance ({mileage_variance:.1f}%)")
        
        elif risk_score >= 40:
            result = "BORDERLINE"
            suspicious_reasons.append(f"Moderate risk score: {risk_score:.1f}/100")
            if service_score > 0:
                suspicious_reasons.append(f"Service history below expected ({service_history}/{expected_services})")
            if mileage_variance > 30:
                suspicious_reasons.append(f"Unusual mileage variance: {mileage_variance:.1f}%")
            if tire_condition == "Poor":
                suspicious_reasons.append("Tire condition needs inspection")
        
        else:
            result = "GENUINE"
            suspicious_reasons.append(f"Low risk score: {risk_score:.1f}/100")
            suspicious_reasons.append(f"Age: {vehicle_age} years, Owners: {owner_number}, Services: {service_history}")
            if mileage_variance <= 30:
                suspicious_reasons.append("Mileage consistent with age")
            if service_history >= expected_services:
                suspicious_reasons.append("Well-maintained service history")
        
        # Nothing to insert here, removing duplicate code
        response = {
            "prediction": result,
            "details": {
                "vehicle_model": data['vehicle_model'],
                "vehicle_age": vehicle_age,
                "owner_type": owner_type,
                "service_history": service_history,
                "tire_condition": tire_condition
            },
            "analysis_factors": suspicious_reasons
        }
        
        # Prepare response with confidence score
        return jsonify(response)
    
    except Exception as e:
        print(f"Error in prediction: {str(e)}")  # Debug print
        return jsonify({"error": str(e)}), 400

if __name__ == '__main__':
    app.run(debug=True, host='127.0.0.1', port=5000)