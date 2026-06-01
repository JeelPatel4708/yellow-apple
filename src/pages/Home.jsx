import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { 
  Utensils, Calculator, Zap, UtensilsCrossed, Footprints, Droplets, 
  LayoutDashboard, Flame, Beef, GlassWater, Activity, MapPin,
  Trophy, ChevronRight, Sparkles, Wheat, Droplet, Home as HomeIcon,
  Crown, StickyNote, Dumbbell, Timer, Loader
} from 'lucide-react';
import { useUserProfile } from '../context/UserProfileContext';
import { BACKEND_URL, API_BASE_URL } from '../config';

export default function Home() {
  const { profile } = useUserProfile();
  const [loading, setLoading] = useState(true);
  
  // Dashboard summary data from database
  const [waterData, setWaterData] = useState({ consumed: 0, target: 8, glassSize: 250 });
  const [foodData, setFoodData] = useState({ 
    calories: 0, calorieTarget: 2000, 
    protein: 0, proteinTarget: 120, 
    carbs: 0, carbsTarget: 250,
    fat: 0, fatTarget: 65
  });
  const [fitnessData, setFitnessData] = useState({ 
    steps: 0, goal: 10000, distance: 0, caloriesBurned: 0, activeMinutes: 0, activities: [], workoutCount: 0
  });

  // Get auth token
  const getAuthToken = () => localStorage.getItem('ya_client_token');

  // Fetch dashboard data from database
  const fetchDashboardData = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      // Fetch all data in parallel
      const [waterRes, foodRes, workoutsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/tracking/water`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_BASE_URL}/api/tracking/food`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_BASE_URL}/api/tracking/workouts`, { headers: { Authorization: `Bearer ${token}` } })
      ]);

      // Process water data
      if (waterRes.ok) {
        const data = await waterRes.json();
        if (data.water) {
          setWaterData({
            consumed: data.water.glasses_consumed || 0,
            target: data.water.glasses_target || 8,
            glassSize: data.water.glass_size_ml || 250
          });
        }
      }

      // Process food data
      if (foodRes.ok) {
        const data = await foodRes.json();
        if (data.food) {
          setFoodData({
            calories: data.food.calories_consumed || 0,
            calorieTarget: data.food.calorie_target || 2000,
            protein: data.food.protein_consumed || 0,
            proteinTarget: data.food.protein_target || 120,
            carbs: data.food.carbs_consumed || 0,
            carbsTarget: data.food.carbs_target || 250,
            fat: data.food.fat_consumed || 0,
            fatTarget: data.food.fat_target || 65
          });
        }
      }

      // Process workout data
      let dbWorkoutCalories = 0;
      let dbWorkoutCount = 0;
      let dbActiveMinutes = 0;
      if (workoutsRes.ok) {
        const data = await workoutsRes.json();
        if (data.workouts) {
          dbWorkoutCalories = data.workouts.reduce((sum, w) => sum + (w.calories_burned || 0), 0);
          dbWorkoutCount = data.workouts.length;
          dbActiveMinutes = data.workouts.reduce((sum, w) => sum + (w.duration_minutes || 0), 0);
        }
      }
    
      // Fetch Google Fit data
      try {
        const googleFitRes = await fetch(`${BACKEND_URL}/api/google-fit/activities`);
        const googleFitData = await googleFitRes.json();
        
        if (!googleFitData.error) {
          // Combine Google Fit data with database workout data
          const googleFitStepCalories = Math.round((googleFitData.steps || 0) * 0.04);
          setFitnessData({ 
            steps: googleFitData.steps || 0, 
            goal: 10000, 
            distance: googleFitData.distance || 0,
            caloriesBurned: (googleFitData.calories || 0) + dbWorkoutCalories + googleFitStepCalories,
            activeMinutes: (googleFitData.activeMinutes || 0) + dbActiveMinutes,
            activities: googleFitData.activities || [],
            workoutCount: dbWorkoutCount
          });
        } else {
          // No Google Fit, just use database data
          setFitnessData(prev => ({
            ...prev,
            caloriesBurned: dbWorkoutCalories,
            activeMinutes: dbActiveMinutes,
            workoutCount: dbWorkoutCount
          }));
        }
      } catch {
        // Failed to fetch Google Fit, just use database data
        setFitnessData(prev => ({
          ...prev,
          caloriesBurned: dbWorkoutCalories,
          activeMinutes: dbActiveMinutes,
          workoutCount: dbWorkoutCount
        }));
      }
    } catch (err) {
      console.error('Error loading dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }, []);
  
  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);
  
  // Calculate progress percentages
  const waterProgress = Math.min((waterData.consumed / waterData.target) * 100, 100);
  const stepsProgress = Math.min((fitnessData.steps / fitnessData.goal) * 100, 100);
  const calorieProgress = Math.min((foodData.calories / foodData.calorieTarget) * 100, 100);
  const proteinProgress = Math.min((foodData.protein / foodData.proteinTarget) * 100, 100);
  const carbsProgress = Math.min((foodData.carbs / foodData.carbsTarget) * 100, 100);
  const fatProgress = Math.min((foodData.fat / foodData.fatTarget) * 100, 100);

  if (loading) {
    return (
      <div className="app-container">
        <Sidebar />
        <main className="main-content">
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '300px' }}>
            <Loader className="spin" size={32} />
            <span style={{ marginLeft: '10px' }}>Loading your dashboard...</span>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="app-container">
      <Sidebar />
      
      <main className="main-content">
        {/* Welcome Header */}
        <div className="welcome-section">
          <div className="welcome-header">
            <h2>
              <HomeIcon className="header-icon" size={28} />
                {profile.name ? `Welcome back, ${profile.name}` : 'Welcome to Yellow Apple'}
            </h2>
          </div>
        </div>

        {/* Today's Overview - Titlebar */}
        <div className="dashboard-titlebar">
          <div className="titlebar-left">
            <LayoutDashboard size={24} />
            <h1>Today's Overview</h1>
          </div>
          <span className="titlebar-date">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
          </span>
        </div>

        {/* Health & Fitness Cards */}
        <div className="dashboard-cards-grid">
          
          {/* Activities Card */}
          <Link to="/home/activity" className="dashboard-card fitness-card">
            <div className="card-header">
              <div className="card-icon fitness">
                <Activity size={22} />
              </div>
              <span className="card-title">Activities</span>
              <ChevronRight size={18} className="card-arrow" />
            </div>
            
            <div className="unified-card-content">
              <div className="ring-section">
                <div className="large-ring">
                  <svg viewBox="0 0 100 100">
                    <circle className="ring-bg" cx="50" cy="50" r="42" />
                    <circle 
                      className="ring-progress steps" 
                      cx="50" cy="50" r="42" 
                      strokeDasharray={`${stepsProgress * 2.64} 264`}
                    />
                  </svg>
                  <div className="ring-center">
                    <span className="ring-main-value">{fitnessData.steps.toLocaleString()}</span>
                    <small>steps</small>
                  </div>
                </div>
                {stepsProgress >= 100 && (
                  <div className="goal-badge">
                    <Trophy size={12} /> Goal!
                  </div>
                )}
              </div>
              
              <div className="card-stats">
                <div className="card-stat">
                  <MapPin size={16} />
                  <div className="stat-info">
                    <span className="stat-value">{fitnessData.distance.toFixed(2)} km</span>
                    <span className="stat-label">Distance</span>
                  </div>
                </div>
                <div className="card-stat">
                  <Flame size={16} />
                  <div className="stat-info">
                    <span className="stat-value">{fitnessData.caloriesBurned} kcal</span>
                    <span className="stat-label">Burned</span>
                  </div>
                </div>
                {fitnessData.activities.length > 0 ? (
                  <div className="card-stat activity-highlight">
                    <Dumbbell size={16} />
                    <div className="stat-info">
                      <span className="stat-value">{fitnessData.activities[0].name}</span>
                      <span className="stat-label">{fitnessData.activities[0].duration} min</span>
                    </div>
                  </div>
                ) : (
                  <div className="card-stat">
                    <Timer size={16} />
                    <div className="stat-info">
                      <span className="stat-value">{fitnessData.activeMinutes} min</span>
                      <span className="stat-label">Active</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </Link>

          {/* Nutrition Card */}
          <Link to="/home/daily-tracker" className="dashboard-card nutrition-card">
            <div className="card-header">
              <div className="card-icon macros">
                <Flame size={22} />
              </div>
              <span className="card-title">Nutrition</span>
              <ChevronRight size={18} className="card-arrow" />
            </div>
            
            <div className="unified-card-content">
              <div className="ring-section">
                <div className="large-ring">
                  <svg viewBox="0 0 100 100">
                    <circle className="ring-bg" cx="50" cy="50" r="42" />
                    <circle 
                      className="ring-progress calories" 
                      cx="50" cy="50" r="42" 
                      strokeDasharray={`${calorieProgress * 2.64} 264`}
                    />
                  </svg>
                  <div className="ring-center">
                    <span className="ring-main-value">{foodData.calories}</span>
                    <small>kcal</small>
                  </div>
                </div>
                {calorieProgress >= 100 && (
                  <div className="goal-badge calories">
                    <Trophy size={12} /> Goal!
                  </div>
                )}
              </div>
              
              <div className="card-stats">
                <div className="card-stat">
                  <Beef size={16} />
                  <div className="stat-info">
                    <span className="stat-value">{foodData.protein}g / {foodData.proteinTarget}g</span>
                    <span className="stat-label">Protein</span>
                  </div>
                </div>
                <div className="card-stat">
                  <Wheat size={16} />
                  <div className="stat-info">
                    <span className="stat-value">{foodData.carbs}g / {foodData.carbsTarget}g</span>
                    <span className="stat-label">Carbs</span>
                  </div>
                </div>
                <div className="card-stat">
                  <Droplet size={16} />
                  <div className="stat-info">
                    <span className="stat-value">{foodData.fat}g / {foodData.fatTarget}g</span>
                    <span className="stat-label">Fat</span>
                  </div>
                </div>
              </div>
            </div>
          </Link>

          {/* Hydration Card */}
          <Link to="/home/daily-tracker" className="dashboard-card hydration-card">
            <div className="card-header">
              <div className="card-icon water">
                <GlassWater size={22} />
              </div>
              <span className="card-title">Hydration</span>
              <ChevronRight size={18} className="card-arrow" />
            </div>
            
            <div className="unified-card-content">
              <div className="ring-section">
                <div className="large-ring">
                  <svg viewBox="0 0 100 100">
                    <circle className="ring-bg" cx="50" cy="50" r="42" />
                    <circle 
                      className="ring-progress water" 
                      cx="50" cy="50" r="42" 
                      strokeDasharray={`${waterProgress * 2.64} 264`}
                    />
                  </svg>
                  <div className="ring-center">
                    <span className="ring-main-value">{waterData.consumed}</span>
                    <small>glasses</small>
                  </div>
                </div>
                {waterProgress >= 100 && (
                  <div className="goal-badge water">
                    <Trophy size={12} /> Hydrated!
                  </div>
                )}
              </div>
              
              <div className="card-stats">
                <div className="card-stat">
                  <Droplets size={16} />
                  <div className="stat-info">
                    <span className="stat-value">{waterData.consumed * waterData.glassSize} ml</span>
                    <span className="stat-label">Consumed</span>
                  </div>
                </div>
                <div className="card-stat">
                  <GlassWater size={16} />
                  <div className="stat-info">
                    <span className="stat-value">{Math.max(0, (waterData.target - waterData.consumed) * waterData.glassSize)} ml</span>
                    <span className="stat-label">Remaining</span>
                  </div>
                </div>
                <div className="card-stat">
                  <Activity size={16} />
                  <div className="stat-info">
                    <span className="stat-value">{Math.round(waterProgress)}%</span>
                    <span className="stat-label">Progress</span>
                  </div>
                </div>
              </div>
            </div>
          </Link>
        </div>

        {/* Explore Section */}
        <div className="quick-actions-section">
          <h3><Zap size={20} /> Explore</h3>
          <div className="features-grid">
            <Link to="/home/food-analyzer" className="feature-card">
              <div className="feature-icon-wrapper">
                <Utensils size={24} />
              </div>
              <h3>Food Analyzer</h3>
              <p>Analyze any food or recipe and get instant nutritional breakdown with AI.</p>
            </Link>
            
            <Link to="/home/meal-plans" className="feature-card">
              <div className="feature-icon-wrapper">
                <UtensilsCrossed size={24} />
              </div>
              <h3>AI Meal Planner</h3>
              <p>Generate personalized meal plans based on your goals and preferences.</p>
            </Link>
            
            <Link to="/home/ai-coach" className="feature-card">
              <div className="feature-icon-wrapper">
                <Sparkles size={24} />
              </div>
              <h3>AI Nutrition Coach</h3>
              <p>Chat with your personal AI coach for diet advice and tips.</p>
            </Link>
            
            <Link to="/home/bmr" className="feature-card">
              <div className="feature-icon-wrapper">
                <Calculator size={24} />
              </div>
              <h3>BMR Calculator</h3>
              <p>Calculate your Basal Metabolic Rate and daily calorie needs.</p>
            </Link>
            
            <Link to="/home/activity" className="feature-card">
              <div className="feature-icon-wrapper">
                <Footprints size={24} />
              </div>
              <h3>Activity & Steps</h3>
              <p>Connect Google Fit to track steps, distance and workouts.</p>
            </Link>
            
            <Link to="/home/daily-tracker" className="feature-card">
              <div className="feature-icon-wrapper">
                <Droplets size={24} />
              </div>
              <h3>Daily Tracker</h3>
              <p>Track water, calories, protein & macros all in one place.</p>
            </Link>
            
            <Link to="/home/notes" className="feature-card">
              <div className="feature-icon-wrapper">
                <StickyNote size={24} />
              </div>
              <h3>My Notes</h3>
              <p>Write and organize your nutrition notes, meal ideas and goals.</p>
            </Link>
            
            <Link to="/home/subscription" className="feature-card">
              <div className="feature-icon-wrapper">
                <Crown size={24} />
              </div>
              <h3>Subscription</h3>
              <p>Manage your plan and unlock AI-powered nutrition features.</p>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
