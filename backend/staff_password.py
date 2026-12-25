"""Generate the value for BOAT_ADMIN_HASH without echoing the password."""
from getpass import getpass
import secrets
from backend.access import password_hash

if __name__ == "__main__":
    password = getpass("New production password: ")
    if len(password) < 14 or password != getpass("Confirm password: "):
        raise SystemExit("Use at least 14 characters and enter the same password twice.")
    salt = secrets.token_hex(16)
    print(salt + ":" + password_hash(password, salt))
