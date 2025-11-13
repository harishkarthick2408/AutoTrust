# Data manipulation libraries
import pandas as pd

def prepare_data():
    # Read the CSV file
    df = pd.read_csv(r'D:\ML-Model\data\vehicle_maintenance_data_1.csv')
    
    # Create fraud labels based on rules
    def create_fraud_labels(row):
        # Rule 1: Old vehicle with poor maintenance
        if row['Vehicle_Age'] > 10 and row['Service_History'] < 2 and row['Tire_Condition'] == 'Poor':
            return 'FRAUDULENT'  # Possible tampering or neglect
        
        # Rule 2: Third owner with poor tires
        if row['Owner_Type'] == 'Third' and row['Tire_Condition'] == 'Poor':
            return 'FRAUDULENT'  # High-risk car
        
        # Rule 3: Well maintained newer vehicle
        if row['Vehicle_Age'] <= 5 and row['Tire_Condition'] == 'Good' and row['Service_History'] >= 2:
            return 'GENUINE'  # Well maintained
        
        # If none of the above conditions are met
        return 'BORDERLINE'  # Needs manual check

    # Create status labels
    df['status'] = df.apply(create_fraud_labels, axis=1)
    
    print("\nVehicle Status Statistics:")
    print(f"Total vehicles analyzed: {len(df)}")
    print(f"Fraudulent vehicles: {len(df[df['status'] == 'FRAUDULENT'])}")
    print(f"Genuine vehicles: {len(df[df['status'] == 'GENUINE'])}")
    print(f"Borderline cases: {len(df[df['status'] == 'BORDERLINE'])}")
    
    return df

def main():
    print("Analyzing data with new rules...")
    df = prepare_data()
    
    # Save summary to a file
    summary_file = 'data/analysis_summary.txt'
    with open(summary_file, 'w') as f:
        f.write("Vehicle Analysis Summary\n")
        f.write("======================\n\n")
        f.write(f"Total vehicles analyzed: {len(df)}\n")
        f.write(f"Fraudulent vehicles: {len(df[df['status'] == 'FRAUDULENT'])}\n")
        f.write(f"Genuine vehicles: {len(df[df['status'] == 'GENUINE'])}\n")
        f.write(f"Borderline cases: {len(df[df['status'] == 'BORDERLINE'])}\n")
    
    print(f"\nAnalysis summary saved to {summary_file}")

if __name__ == "__main__":
    main()