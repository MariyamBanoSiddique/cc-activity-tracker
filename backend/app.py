from flask import Flask, request, jsonify, session, send_from_directory
from werkzeug.utils import secure_filename
from flask_cors import CORS
from datetime import timedelta
import mysql.connector
import os
import re
import time

# ------------------ App Config ------------------ #
app = Flask(__name__)
CORS(app, supports_credentials=True, origins=["http://localhost:3000"])
app.secret_key = os.getenv("SECRET_KEY", "dev-secret")
app.permanent_session_lifetime = timedelta(hours=2)

# Session cookie config
app.config['SESSION_COOKIE_SAMESITE'] = 'Lax'
app.config['SESSION_COOKIE_SECURE'] = False
app.config['SESSION_COOKIE_HTTPONLY'] = True
app.config['SESSION_PERMANENT'] = False

UPLOAD_FOLDER = "uploads"
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)
app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER
ALLOWED_EXTENSIONS = {'pdf'}


# ------------------ Middleware ------------------ #
@app.after_request
def after_request(response):
    response.headers.add('Access-Control-Allow-Origin', 'http://localhost:3000')
    response.headers.add('Access-Control-Allow-Credentials', 'true')
    response.headers.add('Access-Control-Allow-Headers', 'Content-Type,Authorization')
    response.headers.add('Access-Control-Allow-Methods', 'GET,POST,OPTIONS')
    return response


# ------------------ Helpers ------------------ #
def validate_email(email):
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return re.match(pattern, email)


def get_db_connection():
    return mysql.connector.connect(
        host='localhost',
        user='root',
        password='1234',
        database='login'
    )
    

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


# ------------------ Auth Routes ------------------ #
@app.route('/signup', methods=['POST'])
def signup():
    data = request.get_json(force=True)

    username = (data.get('username') or '').strip()
    email = (data.get('email') or '').strip()
    password = data.get('password') or ''
    role = data.get('role')
    student_class = (data.get('student_class') or '').strip() if role == 'student' else None

    if not username or not email or not password or not role:
        return jsonify({'success': False, 'message': 'All fields are required'}), 400
    if role == 'student' and not student_class:
        return jsonify({'success': False, 'message': 'Class is required for students'}), 400
    if not validate_email(email):
        return jsonify({'success': False, 'message': 'Invalid email format'}), 400

    try:
        conn = get_db_connection()
        cursor = conn.cursor()

        if role == "student":
            cursor.execute("SELECT id FROM users WHERE email=%s", (email,))
            if cursor.fetchone():
                return jsonify({'success': False, 'message': 'Email already registered'}), 409

            cursor.execute("""
                INSERT INTO users (username, email, password, student_class)
                VALUES (%s, %s, %s, %s)
            """, (username, email, password, student_class))

        elif role == "admin":
            cursor.execute("SELECT id FROM admin WHERE email=%s", (email,))
            if cursor.fetchone():
                return jsonify({'success': False, 'message': 'Email already registered'}), 409

            cursor.execute("""
                INSERT INTO admin (username, email, password)
                VALUES (%s, %s, %s)
            """, (username, email, password))

        else:
            return jsonify({'success': False, 'message': 'Invalid role'}), 400

        conn.commit()
        return jsonify({'success': True, 'message': f'{role.capitalize()} account created successfully'}), 201

    except mysql.connector.Error as e:
        return jsonify({'success': False, 'message': f'Database error: {e}'}), 500
    finally:
        cursor.close()
        conn.close()

@app.route('/login', methods=['POST'])
def login():
    data = request.get_json(force=True)
    email = (data.get('email') or '').strip()
    password = data.get('password') or ''
    role = data.get('role')
    entered_class = (data.get('student_class') or '').strip() if role == 'student' else None

    if not email or not password or not role:
        return jsonify({"error": "Email, password, and role are required"}), 400

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        if role == 'student':
            cursor.execute("SELECT * FROM users WHERE email = %s", (email,))
        elif role == 'admin':
            cursor.execute("SELECT * FROM admin WHERE email = %s", (email,))
        else:
            return jsonify({"error": "Invalid role"}), 400

        user = cursor.fetchone()
    finally:
        cursor.close()
        conn.close()

    if not user:
        return jsonify({"error": "User not found"}), 404
    if user['password'] != password:
        return jsonify({"error": "Invalid password"}), 401

    if role == 'student':
        db_class = (user.get("student_class") or "").strip()
        if not db_class:
            return jsonify({"error": "Class not assigned. Contact admin."}), 400
        if not entered_class:
            return jsonify({"error": "Class is required"}), 400
        if db_class.lower() != entered_class.lower():
            return jsonify({"error": "Invalid class entered."}), 400
        session["student_class"] = db_class

    # Set session
    session["user_id"] = user["id"]
    session["role"] = role
    session["email"] = email
    session['username'] = user['username']

    return jsonify({
        "success": True,
        "message": "Login successful",
        "role": role,
        "class": user.get("student_class", "Not Assigned")
    }), 200

@app.route('/logout', methods=['POST'])
def logout():
    session.clear()
    return jsonify({'success': True, 'message': 'Logged out successfully'})


@app.route('/check_session')
def check_session():
    if 'role' in session:
        return jsonify({
            'logged_in': True,
            'role': session['role'],
            'email': session.get('email'),
            'student_class': session.get('student_class'),
            'username': session.get('username')
        })
    return jsonify({'logged_in': False})


# ------------------ Serve Uploaded Files ------------------ #
@app.route('/uploads/<path:filename>')
def uploaded_file(filename):
    """
    This route serves uploaded files.
    Use this in the frontend to view attachments for student activities or messages.
    Example URL: http://localhost:5000/uploads/123_activity.pdf
    """
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename, as_attachment=False)


@app.route('/activity', methods=['POST'])
def receive_activity():
    if 'user_id' not in session:
        return jsonify({"error": "Unauthorized"}), 

    student_class = session.get("student_class")
    user_id = session['user_id']

    activity = request.form.get('activity')
    hours = request.form.get('hours')
    file = request.files.get('file')

    if not activity or not file or not hours:
        return jsonify({"error": "Activity, hours and file are required"}), 
    if not allowed_file(file.filename):
        return jsonify({"error": "Only PDF files are allowed"}), 

    try:
        hours = int(hours)
    except ValueError:
        return jsonify({"error": "Hours must be a valid number"}), 

    filename = secure_filename(file.filename)
    unique_filename = f"{user_id}_{int(time.time())}_{filename}"
    filepath = os.path.join(app.config['UPLOAD_FOLDER'], unique_filename)
    file.save(filepath)

    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO activities (activity, student_class, user_id, file_url, status, hours)
        VALUES (%s, %s, %s, %s, %s, %s)
    """, (activity, student_class, user_id, unique_filename, 'pending', hours))
    conn.commit()
    cursor.close()
    conn.close()

    return jsonify({"message": "Activity submitted successfully"})


@app.route("/student/activities")
def get_student_activities():
    if "user_id" not in session:
        return jsonify([])

    user_id = session["user_id"]
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id, activity, student_class, file_url, status, hours FROM activities WHERE user_id=%s ORDER BY id DESC",
            (user_id,)
        )
        rows = cursor.fetchall()
        activities = [{
            "id": row[0],
            "activity": row[1],
            "student_class": row[2],
            "file_url": row[3],
            "status": row[4] or "Pending",
            "hours": row[5]
        } for row in rows]
        return jsonify(activities)
    except Exception as e:
        print("Student activities error:", str(e))
        return jsonify({'error': str(e)}), 
    finally:
        cursor.close()
        conn.close()


@app.route("/get_summary", methods=["GET"])
def get_summary():
    if "user_id" not in session:
        return jsonify({"error": "Unauthorized"}), 

    user_id = session["user_id"]
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT 
                COUNT(*) AS submitted,
                SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved,
                SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
                SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected
            FROM activities
            WHERE user_id = %s
        """, (user_id,))
        summary = cursor.fetchone() or {"submitted": 0, "approved": 0, "pending": 0, "rejected": 0}
        return jsonify(summary)
    except Exception as e:
        print("Error in /get_summary:", e)
        return jsonify({"error": "Server error"}), 
    finally:
        cursor.close()
        conn.close()


# ------------------ Admin Routes ------------------ #
@app.route('/admin/post_event', methods=['POST'])
def post_event():
    data = request.json
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO events (title, description, venue, event_date, event_time, organizer, posted_at) 
        VALUES (%s, %s, %s, %s, %s, %s, %s)
    """, (
        data.get('title'), data.get('description'), data.get('venue'),
        data.get('event_date'), data.get('event_time'), data.get('organizer'),
        data.get('posted_at')
    ))
    conn.commit()
    cursor.close()
    conn.close()
    return jsonify({"message": " Event posted successfully!"})

@app.route('/get_events', methods=['GET'])
def get_events():
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("""
            SELECT id, title, description, venue, event_date, event_time, organizer, posted_at
            FROM events
            ORDER BY posted_at DESC
        """)
        events = cursor.fetchall()

        event_list = []
        for row in events:
            # Convert description to string safely
            if isinstance(row[2], bytes):
                description = row[2].decode('utf-8')
            else:
                description = row[2] if row[2] is not None else ""

            event_list.append({
                'id': row[0],
                'title': row[1] or "",
                'description': description,
                'venue': row[3] or "",
                'event_date': str(row[4]) if row[4] else "",
                'event_time': str(row[5]) if row[5] else "",
                'organizer': row[6] or "",
                'posted_at': row[7].strftime("%Y-%m-%d %H:%M:%S") if row[7] else ""
            })

        response = jsonify(event_list)
        response.headers.add('Content-Type', 'application/json; charset=utf-8')
        return response, 200

    except Exception as e:
        print("Get events error:", str(e))
        return jsonify({'error': str(e)}), 500
    finally:
        cursor.close()
        conn.close()


@app.route('/admin/delete_event', methods=['POST', 'OPTIONS'])
def delete_event():
    if request.method == 'OPTIONS':
        return '', 200
    if 'email' not in session or session.get('role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 401  # added proper status code
    event_id = (request.json or {}).get('id')
    if not event_id:
        return jsonify({'error': 'Event ID is required'}), 400
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM events WHERE id = %s", (event_id,))
        conn.commit()
        if cursor.rowcount == 0:
            return jsonify({'error': 'No matching event found'}), 404
        return jsonify({'message': 'Event deleted successfully'}), 200
    except Exception as e:
        print("Delete event error:", str(e))
        return jsonify({'error': str(e)}), 500
    finally:
        cursor.close()
        conn.close()



@app.route('/admin/update_status', methods=['POST'])
def admin_update_status():
    if 'role' not in session or session['role'] != 'admin':
        return jsonify({'error': 'Unauthorized'}), 

    data = request.get_json()
    activity_id = data.get('activity_id')
    status = data.get('status')

    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("UPDATE activities SET status = %s WHERE id = %s", (status, activity_id))
        conn.commit()
        return jsonify({"message": "Status updated successfully"}), 
    except Exception as e:
        print("Update status error:", e)
        return jsonify({'error': str(e)}), 
    finally:
        cursor.close()
        conn.close()


@app.route('/admin/view_students_with_submissions', methods=['GET'])
def view_students_with_submissions():
    if 'role' not in session or session['role'] != 'admin':
        return jsonify({'error': 'Unauthorized'}), 401
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("""
    SELECT 
        u.id AS user_id, 
        u.username, 
        u.student_class,
        COALESCE(SUM(CASE WHEN a.status = 'approved' THEN a.hours ELSE 0 END), 0) AS total_hours
    FROM users u
    INNER JOIN activities a ON u.id = a.user_id   -- ✅ only students with activities
    GROUP BY u.id, u.username, u.student_class
    ORDER BY u.username
""")

        students = cursor.fetchall()
        return jsonify(students), 200
    except Exception as e:
        print("Error fetching students with submissions:", e)
        return jsonify({'error': str(e)}), 500
    finally:
        cursor.close()
        conn.close()


@app.route('/admin/student_activities/<int:user_id>', methods=['GET'])
def admin_student_activities(user_id):
    if 'role' not in session or session['role'] != 'admin':
        return jsonify({'error': 'Unauthorized'}), 
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT id, activity, student_class, status, file_url, hours FROM activities WHERE user_id = %s ORDER BY id DESC", (user_id,))
        activities = cursor.fetchall()

        # Total approved hours
        cursor.execute("SELECT COALESCE(SUM(hours), 0) AS total_hours FROM activities WHERE user_id = %s AND status = 'approved'", (user_id,))
        total = cursor.fetchone()
        return jsonify({"activities": activities, "total_hours": total["total_hours"]}), 200
    except Exception as e:
        print("Error fetching student activities:", e)
        return jsonify({'error': str(e)}), 
    finally:
        cursor.close()
        conn.close()

# ------------------ SEND MESSAGE ------------------ #
@app.route('/messages/send', methods=['POST'])
def send_message():
    if 'user_id' not in session or 'role' not in session:
        return jsonify({"error": "Not logged in"}), 401

    sender_id = session['user_id']
    sender_role = session['role']

    receiver = request.form.get("receiver")  # singular
    subject = request.form.get("subject")
    content = request.form.get("content")

    if not receiver or not subject or not content:
        return jsonify({"error": "Missing fields"}), 400

    receivers = [r.strip() for r in receiver.split(",") if r.strip()]
    for r in receivers:
        if "@" not in r:
            return jsonify({"error": f"Invalid receiver email: {r}"}), 400

    file_url = None
    if "file" in request.files:
        file = request.files["file"]
        if file and file.filename:
            filename = secure_filename(file.filename)
            filepath = os.path.join(app.config["UPLOAD_FOLDER"], filename)
            file.save(filepath)
            file_url = filename

    try:
        conn = get_db_connection()
        cursor = conn.cursor()

        for email in receivers:
            receiver_id = None
            receiver_role = None

            cursor.execute("SELECT id FROM users WHERE email = %s", (email,))
            row = cursor.fetchone()
            if row:
                receiver_id, receiver_role = row[0], "student"

            if not receiver_id:
                cursor.execute("SELECT id FROM admin WHERE email = %s", (email,))
                row = cursor.fetchone()
                if row:
                    receiver_id, receiver_role = row[0], "admin"

            if not receiver_id:
                continue

            cursor.execute(
                """
                INSERT INTO messages (sender_id, receiver_id, sender_role, receiver_role, subject, content, created_at, file_url)
                VALUES (%s, %s, %s, %s, %s, %s, NOW(), %s)
                """,
                (sender_id, receiver_id, sender_role, receiver_role, subject, content, file_url)
            )

        conn.commit()
        return jsonify({"success": True, "message": "Message sent successfully"}), 200

    except Exception as e:
        print("Error sending message:", e)
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()


# ------------------ INBOX ------------------ #
@app.route('/messages/inbox', methods=['GET'])
def get_inbox():
    if 'user_id' not in session or 'role' not in session:
        return jsonify({"error": "Not logged in"}), 401

    user_id = session['user_id']
    role = session['role']

    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute(
    """
    SELECT m.id, m.subject, m.content, m.created_at, m.file_url, m.is_read,
           CASE 
             WHEN m.sender_role = 'student' THEN u.username
             WHEN m.sender_role = 'admin' THEN a.username
           END AS sender,
           CASE 
             WHEN m.is_read = 0 THEN 1 ELSE 0
           END AS is_new,
           CASE 
             WHEN m.sender_role = 'student' THEN u.email
             WHEN m.sender_role = 'admin' THEN a.email
           END AS sender_email
    FROM messages m
    LEFT JOIN users u ON m.sender_role = 'student' AND m.sender_id = u.id
    LEFT JOIN admin a ON m.sender_role = 'admin' AND m.sender_id = a.id
    WHERE m.receiver_id = %s AND m.receiver_role = %s
    ORDER BY m.created_at DESC
    """,
    (user_id, role)
)


        return jsonify(cursor.fetchall())
    except Exception as e:
        print("Error fetching inbox:", e)
        return jsonify({"error": str(e)}), 
    finally:
        cursor.close()
        conn.close()

# ------------------ SENT ------------------ #
@app.route('/messages/sent', methods=['GET'])
def get_sent():
    if 'user_id' not in session or 'role' not in session:
        return jsonify({"error": "Not logged in"}), 401

    user_id = session['user_id']
    role = session['role']

    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute(
            """
            SELECT m.id, m.subject, m.content, m.created_at,
                   CASE 
                     WHEN m.receiver_role = 'student' THEN u.username
                     WHEN m.receiver_role = 'admin' THEN a.username
                   END AS receiver
            FROM messages m
            LEFT JOIN users u ON m.receiver_role = 'student' AND m.receiver_id = u.id
            LEFT JOIN admin a ON m.receiver_role = 'admin' AND m.receiver_id = a.id
            WHERE m.sender_id = %s AND m.sender_role = %s
            ORDER BY m.created_at DESC
            """,
            (user_id, role)
        )

        messages = cursor.fetchall()
        return jsonify(messages)

    except Exception as e:
        print("Error fetching sent:", e)
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()

@app.route('/messages/read/<int:msg_id>', methods=['POST'])
def mark_as_read(msg_id):
    if 'user_id' not in session or 'role' not in session:
        return jsonify({"error": "Not logged in"}), 401
    
    user_id = session['user_id']
    role = session['role']

    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE messages SET is_read = 1 WHERE id = %s AND receiver_id = %s AND receiver_role = %s",
            (msg_id, user_id, role)
        )
        conn.commit()
        return jsonify({"success": True}),200
    except Exception as e:
        print("Error marking as read:", e)
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()

@app.route('/messages/unread_count', methods=['GET'])
def get_unread_count():
    user_id = session.get('user_id')
    role = session.get('role')
    if not user_id or not role:
        return jsonify({"count": 0}), 
    
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    cursor.execute(
        "SELECT COUNT(*) AS count FROM messages WHERE receiver_id=%s AND receiver_role=%s AND is_read=0",
        (user_id, role)
    )
    result = cursor.fetchone()
    
    cursor.close()
    conn.close()

    return jsonify({"count": result['count'] if result else 0})

# ------------------ Run ------------------ #
if __name__ == '__main__':
    app.run(debug=True)
